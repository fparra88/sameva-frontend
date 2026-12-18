/**
 * Reglas de los formularios del negocio. Espejo de backend/services/formularios_reglas.py
 * (límites, mensajes y validación de respuestas): si cambia una, cambian las dos y sus tests
 * (`formularios.test.ts` / `test_formularios_reglas.py`).
 */
import type { CampoFormulario, TipoCampo } from './tipos'

export const MAX_CAMPOS = 30
export const MAX_OPCIONES = 30
export const MAX_TEXTO = 500
export const MAX_PARRAFO = 4000

export const TIPOS: { id: TipoCampo; etiqueta: string }[] = [
  { id: 'texto', etiqueta: 'Texto corto' }, { id: 'parrafo', etiqueta: 'Texto largo' }, { id: 'numero', etiqueta: 'Número' },
  { id: 'email', etiqueta: 'Correo' }, { id: 'telefono', etiqueta: 'Teléfono' }, { id: 'fecha', etiqueta: 'Fecha' },
  { id: 'si_no', etiqueta: 'Sí / No' }, { id: 'opcion', etiqueta: 'Elegir una opción' }, { id: 'multiple', etiqueta: 'Elegir varias' },
]
export const conOpciones = (t: TipoCampo) => t === 'opcion' || t === 'multiple'

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const TELEFONO = /^\+?[0-9][0-9 ()\-.]{5,24}$/

/** Id estable a partir de la etiqueta; `usados` evita repetidos. Coincide con ^[a-z][a-z0-9_]{0,31}$. */
export function idDeCampo(etiqueta: string, usados: string[]): string {
  const base = etiqueta.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  let id = (!base ? 'campo' : /^[a-z]/.test(base) ? base : `c_${base}`).slice(0, 28).replace(/_+$/, '') || 'campo'
  let n = 2
  while (usados.includes(id)) id = `${id.slice(0, 28)}_${n++}`
  return id
}

/** Primer problema de la definición (o null). Mismos mensajes que el backend. */
export function errorDefinicion(campos: CampoFormulario[]): string | null {
  if (campos.length > MAX_CAMPOS) return `Un formulario admite hasta ${MAX_CAMPOS} campos`
  for (const [i, c] of campos.entries()) {
    const n = i + 1
    if (!c.etiqueta.trim()) return `La etiqueta del campo ${n} no puede estar vacía`
    if (conOpciones(c.tipo)) {
      const ops = (c.opciones ?? []).map((o) => o.trim())
      if (!ops.length || ops.some((o) => !o)) return `El campo ${n} necesita al menos una opción`
      if (ops.length > MAX_OPCIONES) return `El campo ${n} admite hasta ${MAX_OPCIONES} opciones`
      if (new Set(ops).size !== ops.length) return `El campo ${n} tiene opciones repetidas`
    }
  }
  return null
}

/** Errores por campo de una respuesta ({} = válida). */
export function erroresRespuesta(campos: CampoFormulario[], datos: Record<string, unknown>): Record<string, string> {
  const errores: Record<string, string> = {}
  for (const c of campos) {
    const v = datos[c.id]
    const vacio = v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && v.length === 0)
    if (vacio) { if (c.obligatorio) errores[c.id] = 'Este campo es obligatorio'; continue }
    const s = typeof v === 'string' ? v.trim() : ''
    if ((c.tipo === 'texto' || c.tipo === 'email' || c.tipo === 'telefono') && s.length > MAX_TEXTO) errores[c.id] = `Máximo ${MAX_TEXTO} caracteres`
    else if (c.tipo === 'parrafo' && s.length > MAX_PARRAFO) errores[c.id] = `Máximo ${MAX_PARRAFO} caracteres`
    else if (c.tipo === 'email' && !EMAIL.test(s)) errores[c.id] = 'Correo no válido'
    else if (c.tipo === 'telefono' && !TELEFONO.test(s)) errores[c.id] = 'Teléfono no válido'
    else if (c.tipo === 'numero' && !Number.isFinite(Number(String(v).replace(',', '.')))) errores[c.id] = 'Número no válido'
    else if (c.tipo === 'fecha' && !/^\d{4}-\d{2}-\d{2}$/.test(s)) errores[c.id] = 'Fecha no válida (AAAA-MM-DD)'
    else if (c.tipo === 'opcion' && !(c.opciones ?? []).includes(String(v))) errores[c.id] = 'Opción no válida'
    else if (c.tipo === 'multiple' && !(Array.isArray(v) && v.every((x) => (c.opciones ?? []).includes(String(x))))) errores[c.id] = 'Selección no válida'
  }
  return errores
}

/** Teléfonos de un texto pegado o de un CSV: separados por coma, punto y coma, tab o salto de línea. */
export const separarTelefonos = (texto: string): string[] =>
  texto.split(/[\n\r,;\t]+/).map((t) => t.trim()).filter(Boolean)

export const urlPublica = (origen: string, slug: string) => `${origen.replace(/\/$/, '')}/f/${slug}`

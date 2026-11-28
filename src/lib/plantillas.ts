import type { BotonPlantillaIn, CategoriaPlantilla, ComponentePlantilla, CuentaPlantillas, EstadoPlantillaMeta, PlantillaCrearIn, PlantillaUsoAviso } from './tipos'

/**
 * Reglas de las plantillas de WhatsApp en el portal. ESPEJO de backend/services/plantillas_reglas.py (mismos
 * límites, mismo orden de comprobación y mismos mensajes): sirve para avisar antes de enviar; el servidor vuelve
 * a validar todo y su 422 es el que manda. Si cambia una regla, cambian los dos archivos y sus tests
 * (plantillas.test.ts / tests/test_plantillas_tenant.py).
 */

export const MAX_HEADER = 60
export const MAX_CUERPO = 1024
export const MAX_PIE = 60
export const MAX_BOTONES = 10
export const MAX_TEXTO_BOTON = 25

const NOMBRE_RE = /^[a-z0-9_]{1,512}$/
const IDIOMA_RE = /^[a-z]{2}(_[A-Z]{2})?$/
const VARIABLE_RE = /\{\{\s*(\d+)\s*\}\}/g

/** Lo que el formulario deja elegir. AUTHENTICATION no: Meta exige un formato (código + botón copiar) que no armamos. */
export const CATEGORIAS_CREABLES: CategoriaPlantilla[] = ['UTILITY', 'MARKETING']

export const IDIOMAS: { codigo: string; nombre: string }[] = [
  { codigo: 'es_MX', nombre: 'Español (México)' },
  { codigo: 'es', nombre: 'Español' },
  { codigo: 'es_ES', nombre: 'Español (España)' },
  { codigo: 'es_AR', nombre: 'Español (Argentina)' },
  { codigo: 'en_US', nombre: 'Inglés (EE. UU.)' },
  { codigo: 'pt_BR', nombre: 'Portugués (Brasil)' },
]

export const ETIQUETA_CATEGORIA: Record<CategoriaPlantilla, string> = {
  UTILITY: 'Servicio', MARKETING: 'Promoción', AUTHENTICATION: 'Verificación',
}
export const DETALLE_CATEGORIA: Record<CategoriaPlantilla, string> = {
  UTILITY: 'Avisos sobre algo que el cliente ya pidió: pedidos, citas, pagos.',
  MARKETING: 'Ofertas y novedades. Meta la cobra más cara y la revisa con más rigor.',
  AUTHENTICATION: 'Códigos de verificación.',
}

export const ETIQUETA_ESTADO: Record<EstadoPlantillaMeta, string> = {
  PENDING: 'En revisión', APPROVED: 'Aprobada', REJECTED: 'Rechazada', PAUSED: 'Pausada', DISABLED: 'Deshabilitada',
}
export const TONO_ESTADO: Record<EstadoPlantillaMeta, 'ok' | 'info' | 'aviso' | 'gris'> = {
  PENDING: 'info', APPROVED: 'ok', REJECTED: 'aviso', PAUSED: 'gris', DISABLED: 'gris',
}

export const nombreIdioma = (codigo: string) => IDIOMAS.find((i) => i.codigo === codigo)?.nombre ?? codigo

export function textoUso(u: PlantillaUsoAviso): string {
  const aviso = u.tipo === 'recordatorio' ? 'recordatorio de citas' : 'aviso de cancelación'
  return u.activo ? `Usada por el ${aviso}` : `Asignada al ${aviso} (apagado)`
}

/** Lo que Meta acepta como nombre: minúsculas, números y guion bajo. «Promo Verano!» -> «promo_verano». */
export function normalizarNombre(texto: string): string {
  return texto
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 512)
}

/** Números de variable en orden de aparición, sin repetidos: '{{2}} {{1}} {{2}}' -> [2, 1]. */
export function variablesDe(texto: string | null | undefined): number[] {
  const vistas: number[] = []
  for (const m of (texto ?? '').matchAll(VARIABLE_RE)) {
    const n = Number(m[1])
    if (!vistas.includes(n)) vistas.push(n)
  }
  return vistas
}

/** Cuántos ejemplos pide un texto: la cantidad de variables distintas. */
export const cuantasVariables = (texto: string | null | undefined) => variablesDe(texto).length

function validarVariables(texto: string, parte: string, maximo?: number): number {
  const numeros = variablesDe(texto)
  if (!numeros.length) return 0
  const orden = [...numeros].sort((a, b) => a - b)
  if (orden.some((n, i) => n !== i + 1)) throw new Error(`Las variables del ${parte} deben ser consecutivas desde {{1}} (sin saltos)`)
  if (maximo !== undefined && numeros.length > maximo) throw new Error(`El ${parte} admite como máximo ${maximo} variable(s)`)
  return numeros.length
}

function validarEjemplos(valores: string[], esperadas: number, parte: string) {
  const limpios = valores.map((v) => v.trim())
  if (limpios.length !== esperadas || limpios.some((v) => !v)) {
    throw new Error(`Hace falta un ejemplo no vacío por cada variable del ${parte} (${esperadas})`)
  }
}

function validarBoton(b: BotonPlantillaIn) {
  const texto = b.texto.trim()
  if (!texto || texto.length > MAX_TEXTO_BOTON) throw new Error(`El texto del botón va de 1 a ${MAX_TEXTO_BOTON} caracteres`)
  if (b.tipo === 'URL' && !(b.url ?? '').trim().startsWith('https://')) throw new Error('El botón URL necesita una dirección https://')
  if (b.tipo === 'PHONE_NUMBER' && !/^\+\d{8,15}$/.test((b.telefono ?? '').trim())) {
    throw new Error('El botón de llamada necesita un teléfono como +593999999999')
  }
}

/** El primer problema del borrador (mismo orden que el backend), o null si se puede mandar a Meta. */
export function errorBorrador(b: PlantillaCrearIn): string | null {
  try {
    if (!NOMBRE_RE.test(b.nombre)) throw new Error('El nombre solo admite minúsculas, números y guion bajo (sin espacios ni tildes)')
    if (!IDIOMA_RE.test(b.idioma)) throw new Error("El idioma debe verse como 'es' o 'es_MX'")
    const encabezado = b.encabezado ?? ''
    if (encabezado.trim()) {
      if (encabezado.length > MAX_HEADER) throw new Error(`El encabezado admite hasta ${MAX_HEADER} caracteres`)
      if (validarVariables(encabezado, 'encabezado', 1)) validarEjemplos([b.ejemplo_encabezado ?? ''], 1, 'encabezado')
    }
    if (!b.cuerpo.trim()) throw new Error('El cuerpo es obligatorio')
    if (b.cuerpo.length > MAX_CUERPO) throw new Error(`El cuerpo admite hasta ${MAX_CUERPO} caracteres`)
    const n = validarVariables(b.cuerpo, 'cuerpo')
    if (n) {
      const limpio = b.cuerpo.trim()
      if (/^\{\{\s*\d+\s*\}\}/.test(limpio) || /\{\{\s*\d+\s*\}\}$/.test(limpio)) throw new Error('El cuerpo no puede empezar ni terminar con una variable')
      validarEjemplos(b.ejemplos_cuerpo, n, 'cuerpo')
    }
    const pie = b.pie ?? ''
    if (pie.trim()) {
      if (pie.length > MAX_PIE) throw new Error(`El pie admite hasta ${MAX_PIE} caracteres`)
      if (variablesDe(pie).length) throw new Error('El pie no admite variables')
    }
    if (b.botones.length > MAX_BOTONES) throw new Error(`Se admiten hasta ${MAX_BOTONES} botones`)
    b.botones.forEach(validarBoton)
    return null
  } catch (e) {
    return (e as Error).message
  }
}

/** Pone cada valor en su {{n}}; una variable sin valor queda visible como {{n}}. */
export function sustituir(texto: string, valores: string[]): string {
  return texto.replace(VARIABLE_RE, (todo, n: string) => {
    const v = valores[Number(n) - 1]?.trim()
    return v ? v : todo
  })
}

export function textoDe(componentes: ComponentePlantilla[], tipo: string): string | null {
  const c = componentes.find((x) => String(x.type).toUpperCase() === tipo)
  return typeof c?.text === 'string' ? c.text : null
}

export interface BotonVista { tipo: string; texto: string; destino?: string }

export function botonesDe(componentes: ComponentePlantilla[]): BotonVista[] {
  const c = componentes.find((x) => String(x.type).toUpperCase() === 'BUTTONS')
  return (c?.buttons ?? []).map((b) => ({ tipo: b.type, texto: b.text ?? '', destino: b.url ?? b.phone_number }))
}

/** Lo que ve la vista previa: las partes de una plantilla guardada, con valores si los hay. */
export interface PartesPlantilla { encabezado: string | null; cuerpo: string; pie: string | null; botones: BotonVista[] }

export function partesDe(componentes: ComponentePlantilla[], valoresCuerpo: string[] = [], valorEncabezado = ''): PartesPlantilla {
  const encabezado = textoDe(componentes, 'HEADER')
  return {
    encabezado: encabezado ? sustituir(encabezado, [valorEncabezado]) : null,
    cuerpo: sustituir(textoDe(componentes, 'BODY') ?? '', valoresCuerpo),
    pie: textoDe(componentes, 'FOOTER'),
    botones: botonesDe(componentes),
  }
}

/** Las mismas partes desde el borrador del formulario (con los ejemplos puestos). */
export function partesDeBorrador(b: PlantillaCrearIn): PartesPlantilla {
  return {
    encabezado: b.encabezado?.trim() ? sustituir(b.encabezado, [b.ejemplo_encabezado ?? '']) : null,
    cuerpo: sustituir(b.cuerpo, b.ejemplos_cuerpo),
    pie: b.pie?.trim() ? b.pie : null,
    botones: b.botones.map((x) => ({ tipo: x.tipo, texto: x.texto, destino: x.tipo === 'URL' ? x.url : x.telefono })),
  }
}

/** Faltan valores para enviar (mismo criterio que parametros_de_envio). */
export function faltanValores(variablesCuerpo: number, valores: string[], pideEncabezado: boolean, valorEncabezado: string): boolean {
  if (pideEncabezado && !valorEncabezado.trim()) return true
  return valores.length !== variablesCuerpo || valores.some((v) => !v.trim())
}

/** `ruta` con `cuenta=<clave>` (las rutas de /plantillas-whatsapp la aceptan); sin cuenta, igual. */
export function conCuenta(ruta: string, cuenta: string | null | undefined): string {
  if (!cuenta) return ruta
  return `${ruta}${ruta.includes('?') ? '&' : '?'}cuenta=${encodeURIComponent(cuenta)}`
}

/** Cómo se nombra una cuenta en pantalla: por sus números (el principal primero). */
export function etiquetaCuenta(c: CuentaPlantillas): string {
  const numeros = [...c.numeros].sort((a, b) => Number(b.es_principal) - Number(a.es_principal))
  const visibles = numeros.map((n) => n.telefono_visible).filter((t): t is string => !!t)
  if (!visibles.length) return numeros.length > 1 ? `${numeros.length} números` : 'Número sin teléfono visible'
  const resto = numeros.length - visibles.length
  return visibles.join(' · ') + (resto > 0 ? ` y ${resto} más` : '')
}

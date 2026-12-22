import type { AccionGestion, MovimientoGestion, ProductoGestion } from './tipos'

/** "12.000" → "12"; "1.500" → "1.5". */
export const cantidad = (v: string | number | null) => (v === null ? '' : Number(v).toLocaleString('es-MX', { maximumFractionDigits: 3 }))
export const conSigno = (v: string) => (Number(v) > 0 ? `+${cantidad(v)}` : cantidad(v))

/** Lo que se teclea en un campo numérico: vacío = null; coma o punto decimal. `undefined` = no es un número válido. */
export function aNumero(texto: string): number | null | undefined {
  const t = texto.trim()
  if (!t) return null
  return /^\d+([.,]\d+)?$/.test(t) ? Number(t.replace(',', '.')) : undefined
}

export type Nivel = 'agotado' | 'bajo' | 'ok'
export const nivelDe = (p: Pick<ProductoGestion, 'existencia' | 'minimo'>): Nivel =>
  Number(p.existencia) === 0 ? 'agotado' : Number(p.minimo) > 0 && Number(p.existencia) <= Number(p.minimo) ? 'bajo' : 'ok'

/** Existencia que quedaría con ese movimiento (mismo cálculo que la API, que es quien decide). */
export const existenciaTras = (actual: number, tipo: 'entrada' | 'salida' | 'ajuste', n: number) =>
  Math.round((tipo === 'entrada' ? actual + n : tipo === 'salida' ? actual - n : n) * 1000) / 1000

/** "525512345678" → "+52 55 1234 5678". */
export const telefonoLegible = (t: string) =>
  /^52\d{10}$/.test(t) ? `+52 ${t.slice(2, 4)} ${t.slice(4, 8)} ${t.slice(8)}` : `+${t}`

export const ACCION: Record<AccionGestion, string> = {
  alta: 'Alta', edicion: 'Edición', baja: 'Eliminado', entrada: 'Entrada', salida: 'Salida', ajuste: 'Ajuste',
}

const CAMPO: Record<string, string> = {
  nombre: 'nombre', sku: 'clave', descripcion: 'descripción', categoria: 'categoría', unidad: 'unidad', precio: 'precio', costo: 'costo',
  minimo: 'mínimo', visible_clientes: 'visible para clientes', telefono: 'teléfono', correo: 'correo', direccion: 'dirección', notas: 'notas', activo: 'activo',
}
const valor = (v: unknown) => (v === null || v === undefined || v === '' ? 'vacío' : typeof v === 'boolean' ? (v ? 'sí' : 'no') : String(v))

/** Los cambios de un movimiento en una frase: «precio: 150 → 160». */
export const describirCambios = (m: Pick<MovimientoGestion, 'cambios'>) =>
  Object.entries(m.cambios).map(([campo, c]) =>
    'despues' in c ? `${CAMPO[campo] ?? campo}: ${valor(c.antes)} → ${valor(c.despues)}` : `cambió ${CAMPO[campo] ?? campo}`).join(' · ')

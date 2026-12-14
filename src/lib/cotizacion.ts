import { api } from './api'
import type { Cotizacion, CotizacionDetalle, IvaModo, PlantillaCotizacionDatos } from './tipos'

/** Topes que aplica la API (services/cotizaciones.py). */
export const LOGO_MAX_PX = 1200
export const LOGO_MAX_BYTES = 1024 * 1024
export const MAX_PARTIDAS = 100

export const FUENTES: { id: PlantillaCotizacionDatos['fuente']; nombre: string; css: string }[] = [
  { id: 'sans', nombre: 'Sin remates (tipo Arial)', css: '"Liberation Sans", Arial, sans-serif' },
  { id: 'serif', nombre: 'Con remates (tipo Times)', css: '"Liberation Serif", "Times New Roman", serif' },
  { id: 'moderna', nombre: 'Moderna (DejaVu)', css: '"DejaVu Sans", Verdana, sans-serif' },
]

export const PLANTILLA_POR_DEFECTO: PlantillaCotizacionDatos = {
  diseno: 'clasico', color_primario: '#003883', color_secundario: '#0891B2', fuente: 'sans',
  razon_social: '', rfc: '', direccion: '', telefono: '', correo: '', sitio_web: '', condiciones: '', pie: '',
  vigencia_dias: 15, iva_modo: 'agregar', tasa_iva: '16', moneda: 'MXN', prefijo_folio: 'COT',
}

export interface PartidaBorrador { descripcion: string; cantidad: string; precio_unitario: string }

const centavos = (n: number) => Math.round(n * 100)

/**
 * Totales para mostrar mientras se arma la cotización. Mismas reglas que el servidor (que es quien manda: recalcula
 * con Decimal al emitir). Trabaja en centavos para no arrastrar errores de punto flotante.
 */
export function calcularTotales(partidas: PartidaBorrador[], ivaModo: IvaModo, tasa: number) {
  const importes = partidas.map((p) => {
    const c = Number(p.cantidad), pu = Number(p.precio_unitario)
    return Number.isFinite(c) && Number.isFinite(pu) && c > 0 && pu >= 0 ? centavos(c * pu) : 0
  })
  const suma = importes.reduce((a, b) => a + b, 0)
  let subtotal = suma, iva = 0, total = suma
  if (ivaModo === 'agregar') { iva = Math.round(suma * tasa / 100); total = suma + iva }
  else if (ivaModo === 'incluido') { subtotal = Math.round(suma / (1 + tasa / 100)); iva = suma - subtotal }
  return { importes: importes.map((x) => x / 100), subtotal: subtotal / 100, iva: iva / 100, total: total / 100 }
}

export const dineroCot = (v: number | string) =>
  `$${Number(v).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export class LogoInvalido extends Error {}

/**
 * Valida el logo y, si hace falta, lo reduce en el navegador a 1200 px. Se queda en PNG para no perder la
 * transparencia (un logo con fondo blanco sobre el encabezado de color se vería como un recuadro).
 */
export async function prepararLogo(archivo: File): Promise<File> {
  if (!['image/jpeg', 'image/png'].includes(archivo.type)) throw new LogoInvalido('El logo debe ser PNG o JPG.')
  const bmp = await createImageBitmap(archivo).catch(() => { throw new LogoInvalido('No se pudo leer esa imagen.') })
  const escala = Math.min(1, LOGO_MAX_PX / Math.max(bmp.width, bmp.height))
  if (escala === 1 && archivo.size <= LOGO_MAX_BYTES) { bmp.close(); return archivo }
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(bmp.width * escala); lienzo.height = Math.round(bmp.height * escala)
  lienzo.getContext('2d')!.drawImage(bmp, 0, 0, lienzo.width, lienzo.height)
  bmp.close()
  const png = archivo.type === 'image/png'
  const blob = await new Promise<Blob | null>((r) => lienzo.toBlob(r, png ? 'image/png' : 'image/jpeg', 0.9))
  if (!blob || blob.size > LOGO_MAX_BYTES) throw new LogoInvalido('El logo pesa demasiado (máximo 1 MB). Prueba con uno más pequeño.')
  return new File([blob], png ? 'logo.png' : 'logo.jpg', { type: blob.type })
}

/** Abre en otra pestaña un PDF que la API sirve con token (no se puede usar un enlace directo). */
export async function abrirPdf(promesa: Promise<Blob>): Promise<void> {
  // La pestaña se abre antes del await: si se abre después, el navegador la toma como popup y la bloquea.
  const ventana = window.open('', '_blank')
  try {
    const blob = await promesa
    const url = URL.createObjectURL(blob)
    if (ventana) ventana.location.href = url
    else window.location.href = url
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (e) {
    ventana?.close()
    throw e
  }
}

export const pdfCotizacion = (id: string) => api<Blob>(`/cotizaciones/${id}/pdf`, { blob: true })

/** Vuelve a mandar por WhatsApp el MISMO PDF (mismo folio). La conversación debe ser del mismo cliente. */
export const reenviarCotizacion = (conversacionId: string, cotizacionId: string) =>
  api<{ cotizacion: Cotizacion }>(`/conversaciones/${conversacionId}/cotizaciones/${cotizacionId}/reenviar`, { method: 'POST' })

export const detalleCotizacion = (id: string) => api<CotizacionDetalle>(`/cotizaciones/${id}`)

/** "2026-12-30" → "30 dic 2026". Las fechas sin hora se leen como locales: con `new Date('2026-12-30')` (UTC) saldría un día antes. */
export function fechaVigencia(fecha: string): string {
  const d = new Date(`${fecha}T00:00:00`)
  return Number.isNaN(d.getTime()) ? fecha : d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const fechaEmision = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })

/** Partidas de una cotización ya emitida, listas para armar una nueva («Duplicar como nueva»). */
export const partidasABorrador = (d: CotizacionDetalle): PartidaBorrador[] =>
  d.partidas.map((p) => ({ descripcion: p.descripcion, cantidad: String(Number(p.cantidad)), precio_unitario: String(Number(p.precio_unitario)) }))

export const quienEmitio = (c: Pick<Cotizacion, 'emitida_por_agente' | 'emitida_por_nombre'>) =>
  c.emitida_por_agente ? 'Agente de IA' : (c.emitida_por_nombre ?? 'Equipo')

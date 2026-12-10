import { calcularTotales, dineroCot, FUENTES } from '../../../lib/cotizacion'
import type { PlantillaCotizacionDatos } from '../../../lib/tipos'

const EJEMPLO = [
  { descripcion: 'Producto de ejemplo A', cantidad: '2', precio_unitario: '1250' },
  { descripcion: 'Servicio de instalación', cantidad: '1', precio_unitario: '800' },
  { descripcion: 'Producto de ejemplo B (caja con 12 piezas)', cantidad: '3', precio_unitario: '349.90' },
]

/**
 * Maqueta en vivo de la cotización mientras se edita la plantilla. Es una aproximación en HTML de
 * templates/cotizacion/cotizacion.html.j2 (el PDF real lo genera el servidor; «Ver PDF real» lo muestra).
 * Siempre en claro, como el papel, aunque el portal esté en modo oscuro.
 */
export function VistaCotizacion({ p, logoUrl, nombreNegocio }: { p: PlantillaCotizacionDatos; logoUrl: string | null; nombreNegocio: string }) {
  const tasa = Number(p.tasa_iva) || 0
  const t = calcularTotales(EJEMPLO, p.iva_modo, tasa)
  const fuente = FUENTES.find((f) => f.id === p.fuente)?.css
  const moderno = p.diseno === 'moderno'
  const hoy = new Date()
  const vence = new Date(hoy.getTime() + p.vigencia_dias * 86_400_000)
  const f = (d: Date) => d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
  const datos = [p.rfc && `RFC: ${p.rfc}`, p.direccion, [p.telefono && `Tel. ${p.telefono}`, p.correo].filter(Boolean).join(' · '), p.sitio_web].filter(Boolean)
  const etiqueta = { color: p.color_secundario } as const

  return (
    <div aria-label="Vista previa de la cotización" className="overflow-hidden rounded-xl border border-line bg-white p-5 text-[11px] leading-snug text-gray-800 shadow-sm" style={{ fontFamily: fuente }}>
      <div className={`flex items-start justify-between gap-4 ${moderno ? 'rounded-lg p-4 text-white' : 'border-b-[3px] pb-4'}`}
        style={moderno ? { background: p.color_primario } : { borderColor: p.color_primario }}>
        <div className="min-w-0">
          {logoUrl && <div className={moderno ? 'mb-1 inline-block rounded bg-white p-1' : 'mb-1'}><img src={logoUrl} alt="" className="max-h-12 max-w-40 object-contain" /></div>}
          <p className="text-sm font-bold" style={moderno ? undefined : { color: p.color_primario }}>{p.razon_social || nombreNegocio || 'Tu negocio'}</p>
          {datos.map((d) => <p key={d} className="break-words text-[10px]">{d}</p>)}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-bold tracking-wide" style={moderno ? undefined : { color: p.color_secundario }}>COTIZACIÓN</p>
          <p className="font-bold">{(p.prefijo_folio || 'COT').toUpperCase()}-0001</p>
          <p className="text-[10px]">Fecha: {f(hoy)}<br />Válida hasta: {f(vence)}</p>
        </div>
      </div>

      <div className="my-4 grid grid-cols-3 gap-3">
        {[['Cliente', 'Cliente de ejemplo'], ['Atendió', 'Nombre del vendedor'], ['Moneda', p.moneda]].map(([k, v]) => (
          <div key={k}><p className="text-[9px] font-bold uppercase tracking-wider" style={etiqueta}>{k}</p><p>{v}</p></div>
        ))}
      </div>

      <table className="w-full border-collapse">
        <thead><tr className="text-left text-white" style={{ background: p.color_primario }}>
          <th className="px-2 py-1.5">Descripción</th><th className="px-2 py-1.5 text-right">Cant.</th><th className="px-2 py-1.5 text-right">P. unitario</th><th className="px-2 py-1.5 text-right">Importe</th>
        </tr></thead>
        <tbody>
          {EJEMPLO.map((x, i) => (
            <tr key={x.descripcion} className={`border-b border-gray-200 ${i % 2 ? 'bg-gray-50' : ''}`}>
              <td className="px-2 py-1.5">{x.descripcion}</td><td className="px-2 py-1.5 text-right">{x.cantidad}</td>
              <td className="px-2 py-1.5 text-right">{dineroCot(x.precio_unitario)}</td><td className="px-2 py-1.5 text-right">{dineroCot(t.importes[i])}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ml-auto mt-3 w-52">
        {p.iva_modo !== 'sin_iva' && <>
          <p className="flex justify-between px-2 py-0.5"><span>Subtotal</span><span>{dineroCot(t.subtotal)}</span></p>
          <p className="flex justify-between px-2 py-0.5"><span>IVA ({tasa}%)</span><span>{dineroCot(t.iva)}</span></p>
        </>}
        <p className="flex justify-between px-2 py-1 text-xs font-bold text-white" style={{ background: p.color_secundario }}><span>Total {p.moneda}</span><span>{dineroCot(t.total)}</span></p>
      </div>

      {p.condiciones && (
        <div className="mt-4"><p className="text-[9px] font-bold uppercase tracking-wider" style={etiqueta}>Condiciones</p><p className="whitespace-pre-line text-[10px]">{p.condiciones}</p></div>
      )}
      {p.pie && <p className="mt-4 whitespace-pre-line border-t border-gray-200 pt-2 text-center text-[10px] text-gray-500">{p.pie}</p>}
    </div>
  )
}

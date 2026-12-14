import { Plus, Trash } from '@phosphor-icons/react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../components'
import { api, ApiError } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { calcularTotales, dineroCot, MAX_PARTIDAS, type PartidaBorrador } from '../../lib/cotizacion'
import { esGerencia } from '../../lib/roles'
import type { Cotizacion, PlantillaCotizacion } from '../../lib/tipos'
import { useApi } from '../../lib/useApi'
import { Aviso, Dialogo } from '../ui'

const VACIA: PartidaBorrador = { descripcion: '', cantidad: '1', precio_unitario: '' }

const valida = (p: PartidaBorrador) =>
  p.descripcion.trim().length > 0 && Number(p.cantidad) > 0 && p.precio_unitario.trim() !== '' && Number(p.precio_unitario) >= 0

/**
 * Armar una cotización y mandarla como PDF por WhatsApp a la persona de esta conversación. El PDF sale con la
 * plantilla del negocio (Ajustes → Cotización PDF). Los totales de aquí son una guía: el servidor los recalcula.
 */
export function NuevaCotizacion({ conversacionId, clienteNombre, partidasIniciales, abierto, onCerrar, onEnviada }: {
  conversacionId: string
  clienteNombre: string
  /** Para «Duplicar como nueva»: parte de estas partidas (el folio siempre es nuevo). */
  partidasIniciales?: PartidaBorrador[]
  abierto: boolean
  onCerrar: () => void
  onEnviada: (c: Cotizacion) => void
}) {
  const { usuario } = useAuth()
  const plantilla = useApi<PlantillaCotizacion>(abierto ? '/cotizaciones/plantilla' : null)
  const [partidas, setPartidas] = useState<PartidaBorrador[]>([VACIA])
  const [cliente, setCliente] = useState('')
  const [notas, setNotas] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (abierto) { setPartidas(partidasIniciales?.length ? partidasIniciales.map((p) => ({ ...p })) : [{ ...VACIA }]); setCliente(clienteNombre); setNotas(''); setError(null) }
  }, [abierto, clienteNombre, partidasIniciales])

  const pl = plantilla.datos
  const t = calcularTotales(partidas, pl?.iva_modo ?? 'agregar', Number(pl?.tasa_iva ?? 16))
  const listas = partidas.length > 0 && partidas.every(valida)

  const cambiar = (i: number, k: keyof PartidaBorrador, v: string) =>
    setPartidas((ps) => ps.map((p, j) => (j === i ? { ...p, [k]: v } : p)))

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!listas || enviando) return
    setEnviando(true); setError(null)
    try {
      const r = await api<{ cotizacion: Cotizacion }>(`/conversaciones/${conversacionId}/cotizacion`, {
        method: 'POST',
        body: {
          partidas: partidas.map((p) => ({ descripcion: p.descripcion.trim(), cantidad: Number(p.cantidad), precio_unitario: Number(p.precio_unitario) })),
          cliente_nombre: cliente.trim() || null,
          notas: notas.trim() || null,
        },
      })
      onEnviada(r.cotizacion)
    } catch (err) { setError(err instanceof ApiError ? err.message : 'No se pudo enviar la cotización.') }
    finally { setEnviando(false) }
  }

  return (
    <Dialogo abierto={abierto} titulo="Nueva cotización en PDF" onCerrar={onCerrar} ocupado={enviando} ancho="max-w-3xl">
      {!pl && plantilla.cargando ? <div className="p-6 text-center"><Spinner /></div> : (
        <form onSubmit={enviar} className="mt-3 space-y-4">
          <p className="text-sm text-ink-muted">
            Se envía por WhatsApp como PDF con el diseño de tu negocio.
            {esGerencia(usuario) && <> Puedes cambiar el diseño en <Link to="/portal/cuenta?vista=cotizacion" className="font-semibold text-primary underline">Ajustes → Cotización PDF</Link>.</>}
          </p>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-muted">
                  <th className="pb-1 font-medium">Producto o servicio</th>
                  <th className="w-24 pb-1 font-medium">Cantidad</th>
                  <th className="w-32 pb-1 font-medium">Precio unitario</th>
                  <th className="w-28 pb-1 text-right font-medium">Importe</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {partidas.map((p, i) => (
                  <tr key={i} className="align-top">
                    <td className="py-1 pr-2"><input className="field" aria-label={`Descripción de la partida ${i + 1}`} maxLength={300} required value={p.descripcion} onChange={(e) => cambiar(i, 'descripcion', e.target.value)} /></td>
                    <td className="py-1 pr-2"><input className="field" aria-label={`Cantidad de la partida ${i + 1}`} inputMode="decimal" required value={p.cantidad} onChange={(e) => cambiar(i, 'cantidad', e.target.value)} /></td>
                    <td className="py-1 pr-2"><input className="field" aria-label={`Precio unitario de la partida ${i + 1}`} inputMode="decimal" required placeholder="0.00" value={p.precio_unitario} onChange={(e) => cambiar(i, 'precio_unitario', e.target.value)} /></td>
                    <td className="py-1 pt-3.5 text-right tabular-nums">{dineroCot(t.importes[i] ?? 0)}</td>
                    <td className="py-1 pl-1">
                      <button type="button" className="btn-ghost size-11 px-0 hover:text-danger" disabled={partidas.length === 1} aria-label={`Quitar partida ${i + 1}`}
                        onClick={() => setPartidas((ps) => ps.filter((_, j) => j !== i))}><Trash size={15} aria-hidden /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className="btn-ghost" disabled={partidas.length >= MAX_PARTIDAS} onClick={() => setPartidas((ps) => [...ps, { ...VACIA }])}><Plus size={16} aria-hidden /> Agregar partida</button>

          <div className="ml-auto w-full max-w-xs space-y-1 text-sm tabular-nums">
            {pl?.iva_modo !== 'sin_iva' && <>
              <p className="flex justify-between"><span className="text-ink-muted">Subtotal</span><span>{dineroCot(t.subtotal)}</span></p>
              <p className="flex justify-between"><span className="text-ink-muted">IVA ({Number(pl?.tasa_iva ?? 16)}%)</span><span>{dineroCot(t.iva)}</span></p>
            </>}
            <p className="flex justify-between border-t border-line pt-1 text-base font-bold"><span>Total {pl?.moneda ?? 'MXN'}</span><span>{dineroCot(t.total)}</span></p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cot-cliente" className="field-label">Nombre del cliente</label>
              <input id="cot-cliente" className="field" maxLength={150} value={cliente} onChange={(e) => setCliente(e.target.value)} />
            </div>
            <div>
              <label htmlFor="cot-notas" className="field-label">Notas <span className="font-normal text-ink-muted">· opcional</span></label>
              <input id="cot-notas" className="field" maxLength={500} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Ej.: Incluye entrega en zona metropolitana" />
            </div>
          </div>

          {error && <Aviso tipo="error">{error}</Aviso>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" disabled={enviando} onClick={onCerrar}>Cancelar</button>
            <button type="submit" className="btn-primary" disabled={!listas || enviando}>{enviando ? 'Generando y enviando…' : 'Enviar cotización'}</button>
          </div>
        </form>
      )}
    </Dialogo>
  )
}

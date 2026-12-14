import { Copy, Robot } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../components'
import { useAuth } from '../../lib/auth'
import { dineroCot, fechaEmision, partidasABorrador, quienEmitio } from '../../lib/cotizacion'
import type { Cotizacion, CotizacionDetalle } from '../../lib/tipos'
import { useApi } from '../../lib/useApi'
import { NuevaCotizacion } from '../bandeja/NuevaCotizacion'
import { Aviso, Chip, Dialogo } from '../ui'
import { BotonReenviar, BotonVerPdf, ChipVigencia } from './Acciones'

/**
 * Una cotización ya emitida: partidas, totales y cada vez que se envió. Ver PDF y Reenviar usan el documento tal
 * como salió; «Duplicar como nueva» arma otra con las mismas partidas y folio nuevo (para cambiar precios o vigencia).
 */
export function DetalleCotizacion({ id, onCerrar, onCambio }: { id: string | null; onCerrar: () => void; onCambio: () => void }) {
  const { usuario } = useAuth()
  const carga = useApi<CotizacionDetalle>(id ? `/cotizaciones/${id}` : null)
  const [error, setError] = useState<string | null>(null)
  const [duplicando, setDuplicando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const d = carga.datos
  // Estable entre renders: NuevaCotizacion reinicia su formulario cuando cambia esto.
  const iniciales = useMemo(() => (d ? partidasABorrador(d) : undefined), [d])
  const soloLectura = Boolean(usuario?.impersonado_por)

  const cerrar = () => { setError(null); setAviso(null); onCerrar() }
  const hecho = (m: string) => { setAviso(m); setError(null); carga.recargar(true); onCambio() }

  return (
    <>
      <Dialogo abierto={id !== null} titulo={d ? `Cotización ${d.folio}` : 'Cotización'} onCerrar={cerrar} ancho="max-w-2xl">
        {carga.cargando && !d ? <div className="p-6 text-center"><Spinner /></div>
          : carga.error ? <div className="mt-3"><Aviso tipo="error">{carga.error.message}</Aviso></div>
          : d && (
            <div className="mt-3 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <ChipVigencia c={d} />
                <Chip tono={d.envios ? 'info' : 'gris'}>{d.envios ? `Enviada ${d.envios} ${d.envios === 1 ? 'vez' : 'veces'}` : 'Sin enviar'}</Chip>
                {d.emitida_por_agente && <Chip tono="info"><Robot size={12} aria-hidden /> Agente de IA</Chip>}
                <span className="text-ink-muted">· {d.cliente_nombre || 'Sin nombre'} · emitida el {fechaEmision(d.created_at)} por {quienEmitio(d)}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[30rem] text-sm">
                  <thead><tr className="text-left text-xs text-ink-muted">
                    <th className="pb-1 font-medium">Producto o servicio</th><th className="pb-1 text-right font-medium">Cant.</th>
                    <th className="pb-1 text-right font-medium">Precio</th><th className="pb-1 text-right font-medium">Importe</th>
                  </tr></thead>
                  <tbody>
                    {d.partidas.map((p) => (
                      <tr key={p.orden} className="border-t border-line align-top">
                        <td className="py-1.5 pr-2">{p.descripcion}</td>
                        <td className="py-1.5 text-right tabular-nums">{Number(p.cantidad)}</td>
                        <td className="py-1.5 text-right tabular-nums">{dineroCot(p.precio_unitario)}</td>
                        <td className="py-1.5 text-right tabular-nums">{dineroCot(p.importe)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="ml-auto w-full max-w-xs space-y-1 text-sm tabular-nums">
                {d.iva_modo !== 'sin_iva' && <>
                  <p className="flex justify-between"><span className="text-ink-muted">Subtotal</span><span>{dineroCot(d.subtotal)}</span></p>
                  <p className="flex justify-between"><span className="text-ink-muted">IVA ({Number(d.tasa_iva)}%)</span><span>{dineroCot(d.iva)}</span></p>
                </>}
                <p className="flex justify-between border-t border-line pt-1 text-base font-bold"><span>Total {d.moneda}</span><span>{dineroCot(d.total)}</span></p>
              </div>
              {d.notas && <p className="rounded-xl bg-muted/70 p-3 text-sm"><span className="font-medium">Notas: </span>{d.notas}</p>}

              <section aria-label="Envíos">
                <h3 className="mb-1.5 text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">Envíos</h3>
                {d.historial_envios.length ? (
                  <ul className="space-y-1 text-sm">
                    {d.historial_envios.map((e) => (
                      <li key={e.id} className="flex justify-between gap-3">
                        <span>{e.por_agente ? 'Agente de IA' : (e.enviado_por_nombre ?? 'Equipo')}</span>
                        <span className="text-ink-muted">{new Date(e.created_at).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-ink-muted">Todavía no se ha enviado al cliente.</p>}
              </section>

              {aviso && <Aviso tipo="ok">{aviso}</Aviso>}
              {error && (
                <Aviso tipo="error">
                  {error}
                  {d.conversation_id && <> <Link to={`/portal/bandeja/${d.conversation_id}`} className="font-semibold underline">Ir a la conversación</Link></>}
                </Aviso>
              )}

              <div className="flex flex-wrap justify-end gap-2">
                {d.conversation_id && <Link to={`/portal/bandeja/${d.conversation_id}`} className="btn-ghost min-h-10">Ir a la conversación</Link>}
                <BotonVerPdf c={d} onError={setError} />
                {!soloLectura && (
                  <>
                    <button type="button" className="btn-ghost min-h-10" disabled={!d.conversation_id} onClick={() => setDuplicando(true)}
                      title={d.conversation_id ? 'Armar otra con estas partidas (folio nuevo)' : 'La conversación ya no existe'}>
                      <Copy size={16} aria-hidden /> Duplicar como nueva
                    </button>
                    <BotonReenviar c={d} conversacionId={d.conversation_id} onError={setError}
                      onHecho={() => hecho('Cotización reenviada por WhatsApp.')} />
                  </>
                )}
              </div>
            </div>
          )}
      </Dialogo>
      {d?.conversation_id && (
        <NuevaCotizacion conversacionId={d.conversation_id} clienteNombre={d.cliente_nombre} abierto={duplicando}
          partidasIniciales={iniciales}
          onCerrar={() => setDuplicando(false)}
          onEnviada={(nueva: Cotizacion) => { setDuplicando(false); hecho(`Se envió la cotización ${nueva.folio}.`) }} />
      )}
    </>
  )
}

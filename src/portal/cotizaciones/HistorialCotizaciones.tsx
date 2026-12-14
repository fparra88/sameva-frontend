import { MagnifyingGlass, Robot } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../components'
import { useAuth } from '../../lib/auth'
import { dineroCot, fechaEmision, quienEmitio } from '../../lib/cotizacion'
import { esVendedor } from '../../lib/roles'
import type { Cotizacion } from '../../lib/tipos'
import { useApi, useDebounce } from '../../lib/useApi'
import { Aviso, Chip } from '../ui'
import { ChipVigencia } from './Acciones'
import { DetalleCotizacion } from './DetalleCotizacion'

const PAGINA = 50
const SELECT = 'min-h-10 rounded-xl border border-line bg-surface px-3 text-sm outline-none transition focus:border-primary'

/**
 * Historial de cotizaciones del negocio (las del equipo y las del agente). El vendedor solo ve las que él emitió.
 * Cada fila abre el detalle: ver el PDF tal como salió, reenviarlo o duplicarlo como nueva.
 */
export default function HistorialCotizaciones() {
  const { usuario } = useAuth()
  const [q, setQ] = useState('')
  const [origen, setOrigen] = useState('')
  const [vigencia, setVigencia] = useState('')
  const [estado, setEstado] = useState('')
  const [limite, setLimite] = useState(PAGINA)
  const [abierta, setAbierta] = useState<string | null>(null)
  const buscar = useDebounce(q.trim(), 300)

  const ruta = useMemo(() => {
    const qs = new URLSearchParams({ limite: String(limite) })
    if (buscar) qs.set('q', buscar)
    if (origen) qs.set('origen', origen)
    if (vigencia) qs.set('vigencia', vigencia)
    if (estado) qs.set('estado', estado)
    return `/cotizaciones?${qs}`
  }, [buscar, origen, vigencia, estado, limite])
  const lista = useApi<Cotizacion[]>(ruta)
  const filas = lista.datos ?? []
  const filtrado = Boolean(buscar || origen || vigencia || estado)

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-32 pt-8 sm:px-8">
      <h1 className="text-2xl font-bold">Cotizaciones</h1>
      <p className="mt-1 text-sm text-ink-muted">
        {esVendedor(usuario) ? 'Las cotizaciones que tú emitiste.' : 'Las que emitió tu equipo y las que mandó el agente.'}{' '}
        Se guardan tal como salieron: si cambias tu plantilla después, las ya enviadas no cambian.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <div className="relative min-w-[12rem] flex-1">
          <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input aria-label="Buscar por folio o cliente" placeholder="Buscar por folio o cliente" value={q} maxLength={100}
            onChange={(e) => { setQ(e.target.value); setLimite(PAGINA) }} className={`${SELECT} w-full pl-9`} />
        </div>
        <select aria-label="Origen" className={SELECT} value={origen} onChange={(e) => { setOrigen(e.target.value); setLimite(PAGINA) }}>
          <option value="">Todas las personas</option><option value="persona">Del equipo</option><option value="agente">Del agente de IA</option>
        </select>
        <select aria-label="Vigencia" className={SELECT} value={vigencia} onChange={(e) => { setVigencia(e.target.value); setLimite(PAGINA) }}>
          <option value="">Vigentes y vencidas</option><option value="vigente">Vigentes</option><option value="vencida">Vencidas</option>
        </select>
        <select aria-label="Envío" className={SELECT} value={estado} onChange={(e) => { setEstado(e.target.value); setLimite(PAGINA) }}>
          <option value="">Enviadas y sin enviar</option><option value="enviada">Enviadas</option><option value="emitida">Sin enviar</option>
        </select>
      </div>

      <div className="mt-4">
        {lista.cargando && !lista.datos ? <div className="p-10 text-center"><Spinner label="Cargando cotizaciones" /></div>
          : lista.error ? (
            <Aviso tipo="error">
              {lista.error.message}{' '}
              {lista.error.status === 402 && <Link to="/portal/cuenta?vista=suscripcion" className="font-semibold underline">Ver planes</Link>}
            </Aviso>
          ) : !filas.length ? (
            <div className="card p-8 text-center text-sm text-ink-muted">
              {filtrado ? 'Ninguna cotización coincide con esos filtros.'
                : 'Todavía no hay cotizaciones. Se crean desde una conversación de WhatsApp (botón «Enviar cotización en PDF») o las manda el agente.'}
            </div>
          ) : (
            <>
              <ul className="space-y-2">
                {filas.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => setAbierta(c.id)} aria-label={`Abrir cotización ${c.folio}`}
                      className="card flex w-full flex-wrap items-center gap-x-4 gap-y-1 p-3 text-left transition hover:border-primary sm:p-4">
                      <span className="w-24 shrink-0 font-semibold">{c.folio}</span>
                      <span className="min-w-0 flex-1 truncate">{c.cliente_nombre || 'Sin nombre'}</span>
                      <span className="tabular-nums font-semibold">{dineroCot(c.total)} <span className="text-xs font-normal text-ink-muted">{c.moneda}</span></span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <ChipVigencia c={c} />
                        <Chip tono={c.envios ? 'info' : 'gris'}>{c.envios ? `Enviada ${c.envios}×` : 'Sin enviar'}</Chip>
                        {c.emitida_por_agente && <Chip tono="info"><Robot size={12} aria-hidden /> IA</Chip>}
                      </span>
                      <span className="w-full text-xs text-ink-muted sm:w-auto">{fechaEmision(c.created_at)} · {quienEmitio(c)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {filas.length >= limite && limite < 200 && (
                <div className="mt-4 text-center">
                  <button type="button" className="btn-ghost" disabled={lista.cargando} onClick={() => setLimite((n) => Math.min(n + PAGINA, 200))}>Ver más</button>
                </div>
              )}
            </>
          )}
      </div>

      <DetalleCotizacion id={abierta} onCerrar={() => setAbierta(null)} onCambio={() => lista.recargar(true)} />
    </div>
  )
}

import { Robot, User } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Spinner } from '../../../components'
import { fechaCorta, hora } from '../../../lib/formato'
import { ACCION, cantidad, conSigno, describirCambios, telefonoLegible } from '../../../lib/gestion'
import type { MovimientoGestion } from '../../../lib/tipos'
import { useApi } from '../../../lib/useApi'
import { Chip } from '../../ui'
import { ErrorCarga } from './GestionNegocio'

const PAGINA = 50
const TONO = { alta: 'info', edicion: 'gris', baja: 'aviso', entrada: 'ok', salida: 'aviso', ajuste: 'info' } as const
/** Medianoche local de esa fecha (`dias` después), en ISO. */
const limiteDia = (fecha: string, dias = 0) => { const d = new Date(`${fecha}T00:00:00`); d.setDate(d.getDate() + dias); return d.toISOString() }

/** Auditoría: quién cambió qué, cuándo y desde dónde. Solo lectura. */
export function Movimientos() {
  const [params] = useSearchParams()
  const registro = params.get('registro')
  const [f, setF] = useState({ entidad: '', accion: '', origen: '', desde: '', hasta: '' })
  const [limite, setLimite] = useState(PAGINA)
  const poner = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF((x) => ({ ...x, [k]: e.target.value })); setLimite(PAGINA) }

  const qs = new URLSearchParams({ limite: String(limite) })
  if (registro) qs.set('entidad_id', registro)
  for (const k of ['entidad', 'accion', 'origen'] as const) if (f[k]) qs.set(k, f[k])
  if (f.desde) qs.set('desde', limiteDia(f.desde))
  if (f.hasta) qs.set('hasta', limiteDia(f.hasta, 1))
  const lista = useApi<MovimientoGestion[]>(`/gestion/movimientos?${qs}`)
  const filas = lista.datos ?? []

  return (
    <section className="space-y-4" aria-label="Movimientos">
      {registro && (
        <p className="text-sm">Historial de <strong>{filas[0]?.entidad_nombre ?? 'un registro'}</strong>.{' '}
          <Link className="font-semibold text-primary underline" to="/portal/herramientas?categoria=negocio&seccion=movimientos">Ver todos los movimientos</Link></p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {!registro && (
          <select className="field" aria-label="Tipo de registro" value={f.entidad} onChange={poner('entidad')}>
            <option value="">Todo</option><option value="producto">Inventario</option><option value="cliente">Clientes</option><option value="configuracion">Acceso del agente</option>
          </select>
        )}
        <select className="field" aria-label="Movimiento" value={f.accion} onChange={poner('accion')}>
          <option value="">Cualquier movimiento</option>
          {Object.entries(ACCION).map(([id, texto]) => <option key={id} value={id}>{texto}</option>)}
        </select>
        <select className="field" aria-label="Origen" value={f.origen} onChange={poner('origen')}>
          <option value="">Portal y WhatsApp</option><option value="portal">Portal</option><option value="agente">WhatsApp (agente)</option>
        </select>
        <input type="date" className="field" aria-label="Desde" value={f.desde} max={f.hasta || undefined} onChange={poner('desde')} />
        <input type="date" className="field" aria-label="Hasta" value={f.hasta} min={f.desde || undefined} onChange={poner('hasta')} />
      </div>
      {lista.error ? <ErrorCarga error={lista.error} />
        : !lista.datos ? <div className="p-10 text-center"><Spinner label="Cargando movimientos" /></div>
        : !filas.length ? <div className="card p-8 text-center text-sm text-ink-muted">No hay movimientos con esos filtros.</div>
        : (
          <ol className="card divide-y divide-line overflow-hidden">
            {filas.map((m) => (
              <li key={m.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 p-3 text-sm sm:p-4">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="flex flex-wrap items-center gap-2"><Chip tono={TONO[m.accion]}>{ACCION[m.accion]}</Chip><span className="break-words font-semibold">{m.entidad_nombre}</span></p>
                  {describirCambios(m) && <p className="mt-1 break-words text-ink-muted">{describirCambios(m)}</p>}
                  {m.motivo && <p className="mt-1 break-words text-ink-muted">Motivo: {m.motivo}</p>}
                  <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-ink-muted">
                    {m.origen === 'agente' ? <Robot size={13} aria-hidden /> : <User size={13} aria-hidden />}
                    {m.actor_nombre}{m.actor_telefono && ` · ${telefonoLegible(m.actor_telefono)}`} · {m.origen === 'agente' ? 'por WhatsApp' : 'en el portal'}
                  </p>
                </div>
                <div className="ml-auto text-right">
                  {m.cantidad !== null && <p className="font-semibold tabular-nums">{conSigno(m.cantidad)}
                    <span className="block text-xs font-normal text-ink-muted">{cantidad(m.existencia_antes)} → {cantidad(m.existencia_despues)}</span></p>}
                  <time className="text-xs text-ink-muted" dateTime={m.creado_en}>{fechaCorta(m.creado_en)} {hora(m.creado_en)}</time>
                </div>
              </li>
            ))}
          </ol>
        )}
      {filas.length >= limite && (limite < 200
        ? <div className="text-center"><button type="button" className="btn-ghost" disabled={lista.cargando} onClick={() => setLimite((n) => n + PAGINA)}>Ver más</button></div>
        : <p className="text-center text-sm text-ink-muted">Se muestran los 200 más recientes. Usa las fechas para ver anteriores.</p>)}
    </section>
  )
}

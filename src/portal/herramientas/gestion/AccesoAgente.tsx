import { Plus, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { Spinner } from '../../../components'
import { api, ApiError } from '../../../lib/api'
import { telefonoLegible } from '../../../lib/gestion'
import type { ConfigGestion } from '../../../lib/tipos'
import { useApi } from '../../../lib/useApi'
import { Aviso } from '../../ui'
import { ErrorCarga } from './GestionNegocio'

const ACCESOS = [
  { id: 'inventario_agente', nombre: 'Inventario', texto: 'Los clientes pueden preguntar por precio y existencia de los productos visibles. Nunca ven costos ni pueden cambiar nada.' },
  { id: 'clientes_agente', nombre: 'Clientes', texto: 'Cada cliente puede consultar y corregir solo sus propios datos (nombre, correo y dirección). Tu equipo autorizado puede consultar y editar a todos.' },
] as const

/** Qué usa el agente por WhatsApp y qué teléfonos del equipo pueden modificar. Solo gerencia lo cambia. */
export function AccesoAgente({ gestiona }: { gestiona: boolean }) {
  const carga = useApi<ConfigGestion>('/gestion/config')
  const [nueva, setNueva] = useState<ConfigGestion | null>(null)
  const [telefono, setTelefono] = useState('')
  const [nombre, setNombre] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const c = nueva ?? carga.datos

  const enviar = async (ruta: string, method: 'PATCH' | 'POST' | 'DELETE', body?: unknown) => {
    setOcupado(true); setError(null)
    try { setNueva(await api<ConfigGestion>(`/gestion/config${ruta}`, { method, body })); return true }
    catch (e) { setError(e instanceof ApiError ? e.message : 'No se pudo guardar el cambio.'); return false }
    finally { setOcupado(false) }
  }
  const autorizar = async () => {
    if (await enviar('/telefonos', 'POST', { telefono, nombre })) { setTelefono(''); setNombre('') }
  }

  if (carga.error) return <ErrorCarga error={carga.error} />
  if (!c) return <div className="p-10 text-center"><Spinner /></div>
  return (
    <section className="space-y-4" aria-label="Acceso del agente">
      {error && <Aviso tipo="error">{error}</Aviso>}
      <div className="card divide-y divide-line">
        {ACCESOS.map((a) => (
          <div key={a.id} className="flex items-start gap-4 p-4">
            <div className="min-w-0 flex-1"><h2 className="font-semibold">{a.nombre}</h2><p className="mt-1 text-sm text-ink-muted">{a.texto}</p></div>
            <button type="button" role="switch" aria-checked={c[a.id]} aria-label={`El agente usa ${a.nombre.toLowerCase()}`} disabled={!gestiona || ocupado}
              onClick={() => void enviar('', 'PATCH', { [a.id]: !c[a.id] })}
              className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${c[a.id] ? 'bg-success' : 'bg-ink-muted/40'}`}>
              <span className={`absolute left-0.5 top-0.5 size-6 rounded-full bg-white shadow transition-transform ${c[a.id] ? 'translate-x-5' : ''}`} />
            </button>
          </div>
        ))}
      </div>

      <div className="card space-y-3 p-4">
        <h2 className="font-semibold">Teléfonos que pueden modificar por WhatsApp</h2>
        <p className="text-sm text-ink-muted">
          Desde estos números, tu equipo le escribe al WhatsApp del negocio y el agente actualiza: «entraron 20 martillos», «¿qué me falta resurtir?».
          Cada cambio queda en Movimientos. Quien tenga el teléfono podrá modificar tu inventario: autoriza solo a gente de confianza.
        </p>
        {c.telefonos.length === 0 ? <p className="rounded-xl bg-muted p-3 text-sm text-ink-muted">Ningún teléfono autorizado: por WhatsApp nadie puede modificar.</p> : (
          <ul className="divide-y divide-line">
            {c.telefonos.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1"><span className="font-semibold">{t.nombre}</span> <span className="text-ink-muted">{telefonoLegible(t.telefono)}</span></span>
                {gestiona && <button type="button" className="btn-ghost size-9 px-0 hover:text-danger" disabled={ocupado} aria-label={`Quitar a ${t.nombre}`} onClick={() => void enviar(`/telefonos/${t.id}`, 'DELETE')}><Trash size={15} aria-hidden /></button>}
              </li>
            ))}
          </ul>
        )}
        {gestiona ? (
          <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void autorizar() }}>
            <input className="field min-w-0 flex-1 basis-40" aria-label="Nombre" placeholder="Nombre" value={nombre} maxLength={80} onChange={(e) => setNombre(e.target.value)} />
            <input className="field min-w-0 flex-1 basis-40" type="tel" aria-label="Teléfono" placeholder="55 1234 5678" value={telefono} maxLength={30} onChange={(e) => setTelefono(e.target.value)} />
            <button type="submit" className="btn-primary" disabled={ocupado || !nombre.trim() || !telefono.trim()}><Plus size={16} aria-hidden /> Autorizar</button>
          </form>
        ) : <p className="text-xs text-ink-muted">Solo el dueño o un administrador del negocio puede cambiar esto.</p>}
      </div>
    </section>
  )
}

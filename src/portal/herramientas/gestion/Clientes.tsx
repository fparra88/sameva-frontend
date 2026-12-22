import { ClockCounterClockwise, MagnifyingGlass, PencilSimple, Plus, Trash, UsersThree } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../../components'
import { api, ApiError } from '../../../lib/api'
import { telefonoLegible } from '../../../lib/gestion'
import type { ClienteGestion, PaginaGestion } from '../../../lib/tipos'
import { useApi, useDebounce } from '../../../lib/useApi'
import { Aviso, Dialogo } from '../../ui'
import { Campo, ErrorCarga, VerMas } from './GestionNegocio'
import { Eliminar } from './Inventario'

const PAGINA = 50

export function Clientes({ escribe, elimina }: { escribe: boolean; elimina: boolean }) {
  const [q, setQ] = useState('')
  const [limite, setLimite] = useState(PAGINA)
  const buscar = useDebounce(q.trim(), 300)
  const lista = useApi<PaginaGestion<ClienteGestion>>(`/gestion/clientes?${new URLSearchParams({ limite: String(limite), ...(buscar && { q: buscar }) })}`)
  const [editando, setEditando] = useState<ClienteGestion | 'nuevo' | null>(null)
  const [borrando, setBorrando] = useState<ClienteGestion | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const hecho = (m: string) => { setEditando(null); setBorrando(null); setAviso(m); lista.recargar(true) }
  const items = lista.datos?.items ?? []

  return (
    <section className="space-y-4" aria-label="Clientes">
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[12rem] flex-1">
          <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input className="field w-full pl-9" aria-label="Buscar cliente" placeholder="Buscar por nombre, teléfono o correo" value={q} maxLength={100}
            onChange={(e) => { setQ(e.target.value); setLimite(PAGINA) }} />
        </div>
        {escribe && <button type="button" className="btn-primary" onClick={() => { setAviso(null); setEditando('nuevo') }}><Plus size={16} aria-hidden /> Nuevo cliente</button>}
      </div>
      {aviso && <Aviso tipo="ok">{aviso}</Aviso>}
      {lista.error ? <ErrorCarga error={lista.error} />
        : !lista.datos ? <div className="p-10 text-center"><Spinner label="Cargando clientes" /></div>
        : !items.length ? (
          <div className="card p-8 text-center text-sm text-ink-muted">
            <UsersThree size={28} className="mx-auto mb-2" aria-hidden />
            {buscar ? 'Ningún cliente coincide con esa búsqueda.' : <>Aún no tienes clientes registrados. El agente no los usa hasta que lo actives en <Link className="font-semibold text-primary underline" to="/portal/herramientas?categoria=negocio&seccion=agente">Agente</Link>.</>}
          </div>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {items.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 sm:p-4">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="break-words font-semibold">{c.nombre}</p>
                  <p className="flex flex-wrap gap-x-3 break-all text-xs text-ink-muted">
                    {c.telefono && <span>{telefonoLegible(c.telefono)}</span>}{c.correo && <span>{c.correo}</span>}{c.direccion && <span>{c.direccion}</span>}
                  </p>
                  {c.notas && <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{c.notas}</p>}
                </div>
                <div className="flex gap-2">
                  <Link className="btn-ghost size-9 px-0" to={`/portal/herramientas?categoria=negocio&seccion=movimientos&registro=${c.id}`} aria-label={`Historial de ${c.nombre}`} title="Historial"><ClockCounterClockwise size={15} aria-hidden /></Link>
                  {escribe && <button type="button" className="btn-ghost size-9 px-0" onClick={() => { setAviso(null); setEditando(c) }} aria-label={`Editar ${c.nombre}`}><PencilSimple size={15} aria-hidden /></button>}
                  {elimina && <button type="button" className="btn-ghost size-9 px-0 hover:text-danger" onClick={() => { setAviso(null); setBorrando(c) }} aria-label={`Eliminar ${c.nombre}`}><Trash size={15} aria-hidden /></button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      {lista.datos && <VerMas mostrados={items.length} total={lista.datos.total} cargando={lista.cargando} onMas={() => setLimite((n) => Math.min(n + PAGINA, 200))} />}
      {editando && <EditorCliente cliente={editando === 'nuevo' ? null : editando} onCerrar={() => setEditando(null)} onGuardado={hecho} />}
      {borrando && <Eliminar que={borrando.nombre} ruta={`/gestion/clientes/${borrando.id}`} onCerrar={() => setBorrando(null)} onHecho={() => hecho(`Se eliminó a «${borrando.nombre}».`)} />}
    </section>
  )
}

function EditorCliente({ cliente: c, onCerrar, onGuardado }: { cliente: ClienteGestion | null; onCerrar: () => void; onGuardado: (m: string) => void }) {
  const [f, setF] = useState({
    nombre: c?.nombre ?? '', telefono: c?.telefono ? telefonoLegible(c.telefono) : '', correo: c?.correo ?? '', direccion: c?.direccion ?? '', notas: c?.notas ?? '',
  })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const poner = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const guardar = async () => {
    if (!f.nombre.trim()) { setError('Escribe el nombre del cliente.'); return }
    setGuardando(true); setError(null)
    const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || null]))
    try {
      await api(c ? `/gestion/clientes/${c.id}` : '/gestion/clientes', { method: c ? 'PATCH' : 'POST', body })
      onGuardado(c ? 'Cliente actualizado.' : 'Cliente agregado.')
    } catch (e) { setError(e instanceof ApiError ? e.message : 'No se pudo guardar el cliente.'); setGuardando(false) }
  }
  return (
    <Dialogo abierto titulo={c ? 'Editar cliente' : 'Nuevo cliente'} onCerrar={onCerrar} ocupado={guardando}>
      <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); if (!guardando) void guardar() }}>
        <Campo etiqueta="Nombre"><input className="field mt-1" value={f.nombre} maxLength={150} onChange={poner('nombre')} autoFocus /></Campo>
        <Campo etiqueta="Teléfono" ayuda="10 dígitos; para otro país, con «+» y lada. Con él, el agente reconoce al cliente."><input className="field mt-1" type="tel" value={f.telefono} maxLength={30} onChange={poner('telefono')} /></Campo>
        <Campo etiqueta="Correo"><input className="field mt-1" type="email" value={f.correo} maxLength={150} onChange={poner('correo')} /></Campo>
        <Campo etiqueta="Dirección"><input className="field mt-1" value={f.direccion} maxLength={300} onChange={poner('direccion')} /></Campo>
        <Campo etiqueta="Notas internas" ayuda="Solo las ve tu equipo; el agente nunca se las dice al cliente."><textarea className="field mt-1" rows={3} value={f.notas} maxLength={1000} onChange={poner('notas')} /></Campo>
        {error && <Aviso tipo="error">{error}</Aviso>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onCerrar} disabled={guardando}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Dialogo>
  )
}

import { ArrowsDownUp, ClockCounterClockwise, EyeSlash, MagnifyingGlass, Package, PencilSimple, Plus, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../../components'
import { api, ApiError } from '../../../lib/api'
import { pesos } from '../../../lib/formato'
import { aNumero, cantidad, existenciaTras, nivelDe } from '../../../lib/gestion'
import type { PaginaGestion, ProductoGestion, ResumenGestion } from '../../../lib/tipos'
import { useApi, useDebounce } from '../../../lib/useApi'
import { Aviso, Chip, Dialogo } from '../../ui'
import { Campo, ErrorCarga, VerMas } from './GestionNegocio'

const PAGINA = 50
const mensaje = (e: unknown, respaldo: string) => (e instanceof ApiError ? e.message : respaldo)

export function Inventario({ escribe, elimina, onCambio }: { escribe: boolean; elimina: boolean; onCambio: () => void }) {
  const [q, setQ] = useState('')
  const [nivel, setNivel] = useState('')
  const [limite, setLimite] = useState(PAGINA)
  const buscar = useDebounce(q.trim(), 300)
  const qs = new URLSearchParams({ limite: String(limite), ...(buscar && { q: buscar }), ...(nivel && { nivel }) })
  const lista = useApi<PaginaGestion<ProductoGestion>>(`/gestion/productos?${qs}`)
  const resumen = useApi<ResumenGestion>('/gestion/resumen')
  const [editando, setEditando] = useState<ProductoGestion | 'nuevo' | null>(null)
  const [moviendo, setMoviendo] = useState<ProductoGestion | null>(null)
  const [borrando, setBorrando] = useState<ProductoGestion | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const hecho = (m: string) => {
    setEditando(null); setMoviendo(null); setBorrando(null); setAviso(m)
    lista.recargar(true); resumen.recargar(true); onCambio()
  }
  const filtrar = (n: string) => { setNivel(n); setLimite(PAGINA) }
  const items = lista.datos?.items ?? []
  const r = resumen.datos

  return (
    <section className="space-y-4" aria-label="Inventario">
      {r && r.productos > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {([['', 'Productos', r.productos], ['bajo', 'Bajo mínimo', r.bajo_minimo], ['agotado', 'Agotados', r.agotados]] as const).map(([id, texto, n]) => (
            <button key={id} type="button" aria-pressed={nivel === id} onClick={() => filtrar(id)}
              className={`card p-3 text-left transition hover:border-primary ${nivel === id ? 'border-primary' : ''}`}>
              <span className={`block text-2xl font-bold tabular-nums ${id && n > 0 ? 'text-danger' : ''}`}>{n}</span>
              <span className="text-xs text-ink-muted sm:text-sm">{texto}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[12rem] flex-1">
          <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input className="field w-full pl-9" aria-label="Buscar producto" placeholder="Buscar por nombre, clave o categoría" value={q} maxLength={100}
            onChange={(e) => { setQ(e.target.value); setLimite(PAGINA) }} />
        </div>
        {escribe && <button type="button" className="btn-primary" onClick={() => { setAviso(null); setEditando('nuevo') }}><Plus size={16} aria-hidden /> Nuevo producto</button>}
      </div>
      {aviso && <Aviso tipo="ok">{aviso}</Aviso>}

      {lista.error ? <ErrorCarga error={lista.error} />
        : !lista.datos ? <div className="p-10 text-center"><Spinner label="Cargando inventario" /></div>
        : !items.length ? (
          <div className="card p-8 text-center text-sm text-ink-muted">
            <Package size={28} className="mx-auto mb-2" aria-hidden />
            {buscar || nivel ? 'Ningún producto coincide con esa búsqueda.' : 'Aún no tienes productos. Agrega el primero y tu agente podrá responder por precio y existencia.'}
          </div>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {items.map((p) => {
              const n = nivelDe(p)
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 sm:p-4">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="break-words font-semibold">{p.nombre}</p>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                      {p.sku && <span>{p.sku}</span>}{p.categoria && <span>{p.categoria}</span>}
                      <span>{p.precio === null ? 'Sin precio' : pesos(p.precio)}</span>
                      {!p.visible_clientes && <Chip><EyeSlash size={12} aria-hidden /> Oculto para clientes</Chip>}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{cantidad(p.existencia)} <span className="text-xs font-normal text-ink-muted">{p.unidad}</span></p>
                    {n !== 'ok' && <Chip tono="aviso">{n === 'agotado' ? 'Agotado' : `Bajo mínimo (${cantidad(p.minimo)})`}</Chip>}
                  </div>
                  <div className="flex w-full justify-end gap-2 sm:w-auto">
                    {escribe && <button type="button" className="btn-ghost min-h-9 px-3" onClick={() => { setAviso(null); setMoviendo(p) }} aria-label={`Mover existencia de ${p.nombre}`}><ArrowsDownUp size={15} aria-hidden /> Mover</button>}
                    <Link className="btn-ghost size-9 px-0" to={`/portal/herramientas?categoria=negocio&seccion=movimientos&registro=${p.id}`} aria-label={`Historial de ${p.nombre}`} title="Historial"><ClockCounterClockwise size={15} aria-hidden /></Link>
                    {escribe && <button type="button" className="btn-ghost size-9 px-0" onClick={() => { setAviso(null); setEditando(p) }} aria-label={`Editar ${p.nombre}`}><PencilSimple size={15} aria-hidden /></button>}
                    {elimina && <button type="button" className="btn-ghost size-9 px-0 hover:text-danger" onClick={() => { setAviso(null); setBorrando(p) }} aria-label={`Eliminar ${p.nombre}`}><Trash size={15} aria-hidden /></button>}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      {lista.datos && <VerMas mostrados={items.length} total={lista.datos.total} cargando={lista.cargando} onMas={() => setLimite((n) => Math.min(n + PAGINA, 200))} />}

      {editando && <EditorProducto producto={editando === 'nuevo' ? null : editando} onCerrar={() => setEditando(null)} onGuardado={hecho} />}
      {moviendo && <MoverExistencia producto={moviendo} onCerrar={() => setMoviendo(null)} onGuardado={hecho} />}
      {borrando && <Eliminar que={borrando.nombre} ruta={`/gestion/productos/${borrando.id}`} onCerrar={() => setBorrando(null)} onHecho={() => hecho(`Se eliminó «${borrando.nombre}».`)} />}
    </section>
  )
}

function EditorProducto({ producto: p, onCerrar, onGuardado }: { producto: ProductoGestion | null; onCerrar: () => void; onGuardado: (m: string) => void }) {
  const num = (v: string | null | undefined) => (v === null || v === undefined ? '' : String(Number(v)))
  const [f, setF] = useState({
    nombre: p?.nombre ?? '', sku: p?.sku ?? '', categoria: p?.categoria ?? '', unidad: p?.unidad ?? 'pieza', descripcion: p?.descripcion ?? '',
    precio: num(p?.precio), costo: num(p?.costo), minimo: num(p?.minimo ?? '0'), existencia: '',
  })
  const [visible, setVisible] = useState(p?.visible_clientes ?? true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const poner = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))

  const guardar = async () => {
    const [precio, costo, minimo, existencia] = [f.precio, f.costo, f.minimo, f.existencia].map(aNumero)
    if (!f.nombre.trim()) { setError('Escribe el nombre del producto.'); return }
    if ([precio, costo, minimo, existencia].includes(undefined)) { setError('Precio, costo y cantidades deben ser números, sin signos ni letras.'); return }
    setGuardando(true); setError(null)
    const body = {
      nombre: f.nombre.trim(), sku: f.sku.trim() || null, categoria: f.categoria.trim() || null, descripcion: f.descripcion.trim() || null,
      unidad: f.unidad.trim() || 'pieza', precio, costo, minimo: minimo ?? 0, visible_clientes: visible, ...(!p && { existencia }),
    }
    try {
      await api(p ? `/gestion/productos/${p.id}` : '/gestion/productos', { method: p ? 'PATCH' : 'POST', body })
      onGuardado(p ? 'Producto actualizado.' : 'Producto agregado.')
    } catch (e) { setError(mensaje(e, 'No se pudo guardar el producto.')); setGuardando(false) }
  }

  return (
    <Dialogo abierto titulo={p ? 'Editar producto' : 'Nuevo producto'} onCerrar={onCerrar} ocupado={guardando}>
      <form className="mt-4 grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); if (!guardando) void guardar() }}>
        <Campo etiqueta="Nombre" className="col-span-2"><input className="field mt-1" value={f.nombre} maxLength={150} onChange={poner('nombre')} autoFocus /></Campo>
        <Campo etiqueta="Clave (SKU)"><input className="field mt-1" value={f.sku} maxLength={60} onChange={poner('sku')} /></Campo>
        <Campo etiqueta="Categoría"><input className="field mt-1" value={f.categoria} maxLength={80} onChange={poner('categoria')} /></Campo>
        <Campo etiqueta="Precio de venta"><input className="field mt-1" inputMode="decimal" value={f.precio} onChange={poner('precio')} /></Campo>
        <Campo etiqueta="Costo" ayuda="Interno: nunca se dice a clientes."><input className="field mt-1" inputMode="decimal" value={f.costo} onChange={poner('costo')} /></Campo>
        <Campo etiqueta="Unidad"><input className="field mt-1" value={f.unidad} maxLength={20} onChange={poner('unidad')} placeholder="pieza, caja, kg…" /></Campo>
        <Campo etiqueta="Existencia mínima" ayuda="Para avisarte aquí cuándo resurtir."><input className="field mt-1" inputMode="decimal" value={f.minimo} onChange={poner('minimo')} /></Campo>
        {!p && <Campo etiqueta="Existencia inicial"><input className="field mt-1" inputMode="decimal" value={f.existencia} onChange={poner('existencia')} placeholder="0" /></Campo>}
        <Campo etiqueta="Descripción" className="col-span-2"><textarea className="field mt-1" rows={2} value={f.descripcion} maxLength={500} onChange={poner('descripcion')} /></Campo>
        <label className="col-span-2 flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          <span>El agente puede mostrarlo a los clientes <span className="block text-xs text-ink-muted">Verán nombre, descripción, precio y existencia.</span></span>
        </label>
        {p && <p className="col-span-2 text-xs text-ink-muted">Para cambiar la existencia usa «Mover»: así queda registrado quién lo hizo y por qué.</p>}
        {error && <div className="col-span-2"><Aviso tipo="error">{error}</Aviso></div>}
        <div className="col-span-2 mt-2 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onCerrar} disabled={guardando}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Dialogo>
  )
}

const TIPOS = [
  { id: 'entrada', nombre: 'Entrada', ayuda: 'Compra o devolución: suma.' },
  { id: 'salida', nombre: 'Salida', ayuda: 'Venta o merma: resta.' },
  { id: 'ajuste', nombre: 'Ajuste', ayuda: 'Conteo físico: fija el total.' },
] as const

function MoverExistencia({ producto: p, onCerrar, onGuardado }: { producto: ProductoGestion; onCerrar: () => void; onGuardado: (m: string) => void }) {
  const [tipo, setTipo] = useState<(typeof TIPOS)[number]['id']>('entrada')
  const [texto, setTexto] = useState('')
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const n = aNumero(texto)
  const valido = typeof n === 'number' && (n > 0 || tipo === 'ajuste')
  const queda = valido ? existenciaTras(Number(p.existencia), tipo, n) : null

  const guardar = async () => {
    setGuardando(true); setError(null)
    try {
      const r = await api<ProductoGestion>(`/gestion/productos/${p.id}/movimientos`, { method: 'POST', body: { tipo, cantidad: n, motivo: motivo.trim() || null } })
      onGuardado(`${p.nombre}: ahora hay ${cantidad(r.existencia)} (${r.unidad}).`)
    } catch (e) { setError(mensaje(e, 'No se pudo registrar el movimiento.')); setGuardando(false) }
  }
  return (
    <Dialogo abierto titulo={`Mover existencia · ${p.nombre}`} onCerrar={onCerrar} ocupado={guardando}>
      <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); if (valido && queda! >= 0 && !guardando) void guardar() }}>
        <fieldset className="grid grid-cols-3 gap-2">
          <legend className="sr-only">Tipo de movimiento</legend>
          {TIPOS.map((t) => (
            <label key={t.id} className={`cursor-pointer rounded-xl border p-3 text-sm has-[:focus-visible]:outline-2 ${tipo === t.id ? 'border-primary bg-primary-soft' : 'border-line'}`}>
              <input type="radio" name="tipo" className="sr-only" checked={tipo === t.id} onChange={() => setTipo(t.id)} />
              <span className="block font-semibold">{t.nombre}</span><span className="text-xs text-ink-muted">{t.ayuda}</span>
            </label>
          ))}
        </fieldset>
        <Campo etiqueta={tipo === 'ajuste' ? 'Total contado' : 'Cantidad'}><input className="field mt-1" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus /></Campo>
        <Campo etiqueta="Motivo (opcional)"><input className="field mt-1" value={motivo} maxLength={200} onChange={(e) => setMotivo(e.target.value)} placeholder="Venta en mostrador, compra a proveedor…" /></Campo>
        <p className={`text-sm ${queda !== null && queda < 0 ? 'text-danger' : 'text-ink-muted'}`} aria-live="polite">
          Hay {cantidad(p.existencia)} ({p.unidad}).{queda !== null && (queda < 0 ? ' No alcanza para esa salida.' : ` Quedarán ${cantidad(queda)}.`)}
        </p>
        {error && <Aviso tipo="error">{error}</Aviso>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onCerrar} disabled={guardando}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={!valido || queda! < 0 || guardando}>{guardando ? 'Registrando…' : 'Registrar'}</button>
        </div>
      </form>
    </Dialogo>
  )
}

export function Eliminar({ que, ruta, onCerrar, onHecho }: { que: string; ruta: string; onCerrar: () => void; onHecho: () => void }) {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const borrar = async () => {
    setOcupado(true); setError(null)
    try { await api(ruta, { method: 'DELETE' }); onHecho() }
    catch (e) { setError(mensaje(e, 'No se pudo eliminar.')); setOcupado(false) }
  }
  return (
    <Dialogo abierto titulo={`¿Eliminar «${que}»?`} onCerrar={onCerrar} ocupado={ocupado}>
      <p className="mt-2 text-sm text-ink-muted">No se puede deshacer. Su historial de movimientos se conserva.</p>
      {error && <div className="mt-3"><Aviso tipo="error">{error}</Aviso></div>}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={onCerrar} disabled={ocupado}>Cancelar</button>
        <button type="button" className="btn-primary !bg-danger" onClick={() => void borrar()} disabled={ocupado}>{ocupado ? 'Eliminando…' : 'Eliminar'}</button>
      </div>
    </Dialogo>
  )
}

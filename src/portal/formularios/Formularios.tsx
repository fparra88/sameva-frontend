import { ArrowDown, ArrowUp, ClipboardText, Copy, DownloadSimple, PaperPlaneTilt, PencilSimple, Plus, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../components'
import { api, ApiError } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { fechaCorta, hora } from '../../lib/formato'
import {
  conOpciones, errorDefinicion, idDeCampo, MAX_CAMPOS, separarTelefonos, TIPOS, urlPublica,
} from '../../lib/formularios'
import type {
  CampoFormulario, ContactoFormulario, CupoFormularios, FormularioNegocio, RespuestaFormulario, ResultadoEnvioFormulario, TipoCampo,
} from '../../lib/tipos'
import { useApi, useDebounce } from '../../lib/useApi'
import { Aviso, Chip, Dialogo } from '../ui'

const mensaje = (e: unknown, respaldo: string) => (e instanceof ApiError ? e.message : respaldo)
const ETIQUETA_ESTADO = { borrador: 'Borrador', publicado: 'Publicado', cerrado: 'Cerrado' } as const
const TONO_ESTADO = { borrador: 'gris', publicado: 'ok', cerrado: 'aviso' } as const
const ETIQUETA_ENVIO: Record<string, string> = {
  enviado: 'Enviado', fallido: 'No se pudo enviar', omitido_baja: 'Omitido: pidió no recibir mensajes',
  omitido_repetido: 'Omitido: ya se le envió', omitido_telefono: 'Omitido: teléfono no válido',
}

/** El servicio lo habilita la plataforma por negocio: sin él la API responde 403 `servicio_no_habilitado`. */
export default function Formularios() {
  const { usuario } = useAuth()
  const lista = useApi<FormularioNegocio[]>('/formularios')
  const cupo = useApi<CupoFormularios>('/formularios/cupo')
  const [editando, setEditando] = useState<FormularioNegocio | 'nuevo' | null>(null)
  const [viendo, setViendo] = useState<FormularioNegocio | null>(null)
  const [enviando, setEnviando] = useState<FormularioNegocio | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const soporte = Boolean(usuario?.impersonado_por)

  if (lista.cargando) return <div className="grid min-h-[40vh] place-items-center"><Spinner /></div>
  if (lista.error?.codigo === 'servicio_no_habilitado' || lista.error?.status === 403) {
    return (
      <section className="mx-auto max-w-2xl p-4 sm:p-6">
        <h1 className="text-xl font-bold">Formularios</h1>
        <p className="mt-2 text-sm text-ink-muted">Este servicio no está habilitado para tu negocio. Escríbenos si quieres activarlo.</p>
        <Link to="/portal/herramientas" className="btn-ghost mt-4 inline-flex">Volver a Herramientas</Link>
      </section>
    )
  }
  const formularios = lista.datos ?? []

  const recargar = () => { lista.recargar(true); cupo.recargar(true) }
  const copiar = (f: FormularioNegocio) => {
    void navigator.clipboard?.writeText(urlPublica(window.location.origin, f.slug)).then(() => setAviso('Enlace copiado'))
  }
  const poner = async (f: FormularioNegocio, estado: string) => {
    setAviso(null)
    try { await api(`/formularios/${f.id}/estado`, { method: 'PUT', body: { estado } }); recargar() }
    catch (e) { setAviso(mensaje(e, 'No se pudo cambiar el estado')) }
  }
  const borrar = async (f: FormularioNegocio) => {
    if (!window.confirm(`¿Eliminar «${f.titulo}» y sus ${f.respuestas} respuestas? No se puede deshacer.`)) return
    try { await api(`/formularios/${f.id}`, { method: 'DELETE' }); recargar() }
    catch (e) { setAviso(mensaje(e, 'No se pudo eliminar')) }
  }

  return (
    <section className="mx-auto max-w-4xl space-y-4 p-4 pb-28 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Formularios</h1>
          <p className="text-sm text-ink-muted">Crea formularios, compártelos por enlace o por WhatsApp y recibe las respuestas aquí.</p>
        </div>
        {!soporte && <button type="button" className="btn-primary" onClick={() => setEditando('nuevo')}><Plus size={16} aria-hidden /> Nuevo formulario</button>}
      </header>

      {cupo.datos && (
        <div className="card p-3 text-sm">
          Mensajes de WhatsApp este mes: <strong>{cupo.datos.usado}</strong> de <strong>{cupo.datos.cupo}</strong>
          <span className="text-ink-muted"> · te quedan {cupo.datos.restante}</span>
          {!cupo.datos.envio_activo && <span className="text-ink-muted"> · el envío por WhatsApp aún no está disponible; puedes compartir el enlace.</span>}
        </div>
      )}
      {aviso && <Aviso tipo="info">{aviso}</Aviso>}

      {formularios.length === 0 ? (
        <div className="card p-8 text-center text-sm text-ink-muted"><ClipboardText size={28} className="mx-auto mb-2" aria-hidden />Aún no tienes formularios.</div>
      ) : (
        <ul className="space-y-3">
          {formularios.map((f) => (
            <li key={f.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate font-semibold">{f.titulo}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  <Chip tono={TONO_ESTADO[f.estado]}>{ETIQUETA_ESTADO[f.estado]}</Chip>
                  {f.campos.length} campos · {f.respuestas} respuestas · {fechaCorta(f.creado_en)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-ghost min-h-8 px-2.5 text-xs" onClick={() => setViendo(f)}>Respuestas</button>
                {f.estado === 'publicado' && <button type="button" className="btn-ghost min-h-8 px-2.5 text-xs" onClick={() => copiar(f)}><Copy size={13} aria-hidden /> Copiar enlace</button>}
                {!soporte && <>
                  {f.estado === 'publicado' && <button type="button" className="btn-ghost min-h-8 px-2.5 text-xs" onClick={() => setEnviando(f)}><PaperPlaneTilt size={13} aria-hidden /> Enviar</button>}
                  <button type="button" className="btn-ghost min-h-8 px-2.5 text-xs" aria-label="Editar" onClick={() => setEditando(f)}><PencilSimple size={13} aria-hidden /> Editar</button>
                  {f.estado === 'publicado'
                    ? <button type="button" className="btn-ghost min-h-8 px-2.5 text-xs" onClick={() => void poner(f, 'cerrado')}>Cerrar</button>
                    : <button type="button" className="btn-ghost min-h-8 px-2.5 text-xs" onClick={() => void poner(f, 'publicado')}>Publicar</button>}
                  <button type="button" className="btn-ghost min-h-8 px-2.5 text-xs text-danger" aria-label="Eliminar" onClick={() => void borrar(f)}><Trash size={13} aria-hidden /></button>
                </>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {editando && <Editor formulario={editando === 'nuevo' ? null : editando} onCerrar={() => setEditando(null)} onGuardado={() => { setEditando(null); recargar() }} />}
      {viendo && <Respuestas formulario={viendo} onCerrar={() => setViendo(null)} />}
      {enviando && cupo.datos && <Envio formulario={enviando} cupo={cupo.datos} onCerrar={() => { setEnviando(null); recargar() }} />}
    </section>
  )
}

// ---------------------------------------------------------------- Editor
function Editor({ formulario, onCerrar, onGuardado }: { formulario: FormularioNegocio | null; onCerrar: () => void; onGuardado: () => void }) {
  const [titulo, setTitulo] = useState(formulario?.titulo ?? '')
  const [descripcion, setDescripcion] = useState(formulario?.descripcion ?? '')
  const [final, setFinal] = useState(formulario?.mensaje_final ?? '')
  const [campos, setCampos] = useState<CampoFormulario[]>(formulario?.campos ?? [])
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bloqueado = Boolean(formulario && formulario.respuestas > 0)

  const cambiar = (i: number, p: Partial<CampoFormulario>) => setCampos((cs) => cs.map((c, j) => (j === i ? { ...c, ...p } : c)))
  const mover = (i: number, d: -1 | 1) => setCampos((cs) => {
    const j = i + d
    if (j < 0 || j >= cs.length) return cs
    const copia = [...cs]; [copia[i], copia[j]] = [copia[j], copia[i]]; return copia
  })
  const agregar = () => setCampos((cs) => [...cs, { id: idDeCampo('campo', cs.map((c) => c.id)), tipo: 'texto', etiqueta: '', obligatorio: false }])
  const cambiarTipo = (i: number, tipo: TipoCampo) => cambiar(i, { tipo, opciones: conOpciones(tipo) ? campos[i].opciones ?? [''] : undefined })

  const guardar = async () => {
    const problema = !titulo.trim() ? 'Escribe un título' : errorDefinicion(campos)
    if (problema) { setError(problema); return }
    // El id se fija al guardar a partir de la etiqueta y nunca cambia después (las respuestas lo usan).
    const usados: string[] = []
    const finales = campos.map((c) => {
      const id = formulario?.campos.some((o) => o.id === c.id) ? c.id : idDeCampo(c.etiqueta, usados)
      usados.push(id)
      return { ...c, id, etiqueta: c.etiqueta.trim(), opciones: conOpciones(c.tipo) ? (c.opciones ?? []).map((o) => o.trim()) : undefined }
    })
    setGuardando(true); setError(null)
    const cuerpo = { titulo: titulo.trim(), descripcion: descripcion.trim() || null, mensaje_final: final.trim() || null, ...(bloqueado ? {} : { campos: finales }) }
    try {
      if (formulario) await api(`/formularios/${formulario.id}`, { method: 'PATCH', body: cuerpo })
      else await api('/formularios', { method: 'POST', body: { ...cuerpo, campos: finales } })
      onGuardado()
    } catch (e) { setError(mensaje(e, 'No se pudo guardar')); setGuardando(false) }
  }

  return (
    <Dialogo abierto titulo={formulario ? 'Editar formulario' : 'Nuevo formulario'} onCerrar={onCerrar} ocupado={guardando} ancho="max-w-2xl">
      <div className="mt-4 space-y-3">
        <label className="block text-sm font-medium">Título
          <input className="field mt-1" value={titulo} maxLength={120} onChange={(e) => setTitulo(e.target.value)} disabled={guardando} autoFocus />
        </label>
        <label className="block text-sm font-medium">Descripción (opcional)
          <textarea className="field mt-1" rows={2} value={descripcion} maxLength={1000} onChange={(e) => setDescripcion(e.target.value)} disabled={guardando} />
        </label>
        {bloqueado && <Aviso tipo="info">Ya hay respuestas: los campos no se pueden cambiar. Duplica el formulario si necesitas otros.</Aviso>}
        <div className="space-y-2">
          {campos.map((c, i) => (
            <fieldset key={c.id} className="rounded-xl border border-line p-3" disabled={bloqueado || guardando}>
              <div className="flex flex-wrap items-center gap-2">
                <input className="field min-w-0 flex-1" placeholder={`Pregunta ${i + 1}`} aria-label={`Etiqueta del campo ${i + 1}`} value={c.etiqueta} maxLength={120} onChange={(e) => cambiar(i, { etiqueta: e.target.value })} />
                <select className="field w-auto" aria-label={`Tipo del campo ${i + 1}`} value={c.tipo} onChange={(e) => cambiarTipo(i, e.target.value as TipoCampo)}>
                  {TIPOS.map((t) => <option key={t.id} value={t.id}>{t.etiqueta}</option>)}
                </select>
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={c.obligatorio} onChange={(e) => cambiar(i, { obligatorio: e.target.checked })} /> Obligatorio</label>
                <button type="button" className="btn-ghost min-h-8 px-2" aria-label="Subir" onClick={() => mover(i, -1)}><ArrowUp size={14} aria-hidden /></button>
                <button type="button" className="btn-ghost min-h-8 px-2" aria-label="Bajar" onClick={() => mover(i, 1)}><ArrowDown size={14} aria-hidden /></button>
                <button type="button" className="btn-ghost min-h-8 px-2 text-danger" aria-label="Quitar campo" onClick={() => setCampos((cs) => cs.filter((_, j) => j !== i))}><Trash size={14} aria-hidden /></button>
              </div>
              {conOpciones(c.tipo) && (
                <label className="mt-2 block text-xs text-ink-muted">Opciones (una por línea)
                  <textarea className="field mt-1" rows={3} value={(c.opciones ?? []).join('\n')} onChange={(e) => cambiar(i, { opciones: e.target.value.split('\n') })} />
                </label>
              )}
            </fieldset>
          ))}
          {!bloqueado && campos.length < MAX_CAMPOS && (
            <button type="button" className="btn-ghost" onClick={agregar} disabled={guardando}><Plus size={14} aria-hidden /> Agregar campo</button>
          )}
        </div>
        <label className="block text-sm font-medium">Mensaje al terminar (opcional)
          <input className="field mt-1" value={final} maxLength={500} onChange={(e) => setFinal(e.target.value)} disabled={guardando} placeholder="¡Gracias! Recibimos tus respuestas." />
        </label>
        {error && <Aviso tipo="error">{error}</Aviso>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onCerrar} disabled={guardando}>Cancelar</button>
          <button type="button" className="btn-primary" onClick={() => void guardar()} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </div>
    </Dialogo>
  )
}

// ---------------------------------------------------------------- Respuestas
const valorTexto = (v: unknown) => (v === undefined || v === null ? '' : typeof v === 'boolean' ? (v ? 'Sí' : 'No') : Array.isArray(v) ? v.join(', ') : String(v))

function Respuestas({ formulario, onCerrar }: { formulario: FormularioNegocio; onCerrar: () => void }) {
  const datos = useApi<RespuestaFormulario[]>(`/formularios/${formulario.id}/respuestas?limite=200`)
  const [error, setError] = useState<string | null>(null)
  const descargar = async () => {
    try {
      const blob = await api<Blob>(`/formularios/${formulario.id}/respuestas.csv`, { blob: true })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href = url; a.download = 'respuestas.csv'; a.click()
      URL.revokeObjectURL(url)
    } catch (e) { setError(mensaje(e, 'No se pudo descargar')) }
  }
  const filas = datos.datos ?? []
  return (
    <Dialogo abierto titulo={`Respuestas · ${formulario.titulo}`} onCerrar={onCerrar} ancho="max-w-4xl">
      <div className="mt-3 space-y-3">
        <div className="flex justify-end"><button type="button" className="btn-ghost" onClick={() => void descargar()} disabled={!filas.length}><DownloadSimple size={14} aria-hidden /> Descargar CSV</button></div>
        {error && <Aviso tipo="error">{error}</Aviso>}
        {datos.cargando ? <Spinner /> : !filas.length ? <p className="text-sm text-ink-muted">Todavía no hay respuestas.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-line text-xs text-ink-muted">
                <th className="p-2">Fecha</th>{formulario.campos.map((c) => <th key={c.id} className="p-2">{c.etiqueta}</th>)}
              </tr></thead>
              <tbody>{filas.map((r) => (
                <tr key={r.id} className="border-b border-line align-top">
                  <td className="whitespace-nowrap p-2">{fechaCorta(r.creado_en)} {hora(r.creado_en)}</td>
                  {/* Texto plano: las respuestas son de terceros y nunca se interpretan como HTML. */}
                  {formulario.campos.map((c) => <td key={c.id} className="max-w-[16rem] break-words p-2">{valorTexto(r.datos[c.id])}</td>)}
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </Dialogo>
  )
}

// ---------------------------------------------------------------- Envío
function Envio({ formulario, cupo, onCerrar }: { formulario: FormularioNegocio; cupo: CupoFormularios; onCerrar: () => void }) {
  const [busqueda, setBusqueda] = useState('')
  const q = useDebounce(busqueda.trim(), 300)
  const contactos = useApi<ContactoFormulario[]>(`/formularios/contactos${q ? `?q=${encodeURIComponent(q)}` : ''}`)
  const [elegidos, setElegidos] = useState<string[]>([])
  const [pegados, setPegados] = useState('')
  const [permiso, setPermiso] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultado, setResultado] = useState<ResultadoEnvioFormulario | null>(null)

  const telefonos = separarTelefonos(pegados)
  const total = elegidos.length + telefonos.length

  const enviar = async () => {
    setEnviando(true); setError(null)
    try {
      setResultado(await api<ResultadoEnvioFormulario>(`/formularios/${formulario.id}/envios`, {
        method: 'POST', body: { contacto_ids: elegidos, telefonos, declara_permiso: permiso },
      }))
    } catch (e) { setError(mensaje(e, 'No se pudo enviar')) } finally { setEnviando(false) }
  }
  const cargarArchivo = (f: File | undefined) => { if (f) void f.text().then((t) => setPegados((p) => `${p}\n${t}`.trim())) }

  return (
    <Dialogo abierto titulo={`Enviar por WhatsApp · ${formulario.titulo}`} onCerrar={onCerrar} ocupado={enviando} ancho="max-w-2xl">
      {resultado ? (
        <div className="mt-4 space-y-3">
          <Aviso tipo={resultado.enviados ? 'ok' : 'info'}>Enviados: {resultado.enviados}. Te quedan {resultado.cupo.restante} mensajes este mes.</Aviso>
          <ul className="max-h-60 space-y-1 overflow-y-auto text-sm">
            {resultado.resultados.map((r, i) => <li key={i} className="flex justify-between gap-2"><span>{r.telefono}</span><span className="text-ink-muted">{ETIQUETA_ENVIO[r.estado] ?? r.estado}</span></li>)}
          </ul>
          <div className="flex justify-end"><button type="button" className="btn-primary" onClick={onCerrar}>Listo</button></div>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-ink-muted">Se enviará un mensaje con el nombre de tu negocio y el enlace del formulario desde la línea de OperativAI. Te quedan <strong>{cupo.restante}</strong> mensajes este mes.</p>
          <div>
            <input className="field" placeholder="Buscar en tus contactos" aria-label="Buscar contactos" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            <ul className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-line">
              {contactos.cargando ? <li className="p-2 text-sm text-ink-muted">Cargando…</li> : (contactos.datos ?? []).length === 0 ? <li className="p-2 text-sm text-ink-muted">Sin contactos con WhatsApp.</li> :
                (contactos.datos ?? []).map((c) => (
                  <li key={c.id}><label className="flex cursor-pointer items-center gap-2 p-2 text-sm hover:bg-muted">
                    <input type="checkbox" checked={elegidos.includes(c.id)} onChange={(e) => setElegidos((x) => (e.target.checked ? [...x, c.id] : x.filter((i) => i !== c.id)))} />
                    {c.nombre || 'Sin nombre'} <span className="text-ink-muted">{c.telefono}</span>
                  </label></li>
                ))}
            </ul>
          </div>
          <label className="block text-sm font-medium">Otros teléfonos (uno por línea, o separados por coma)
            <textarea className="field mt-1" rows={3} value={pegados} onChange={(e) => setPegados(e.target.value)} placeholder="55 1234 5678" />
          </label>
          <input type="file" accept=".csv,.txt,text/csv,text/plain" aria-label="Cargar CSV de teléfonos" className="text-xs" onChange={(e) => cargarArchivo(e.target.files?.[0])} />
          <label className="flex items-start gap-2 rounded-xl bg-muted p-3 text-sm">
            <input type="checkbox" className="mt-1" checked={permiso} onChange={(e) => setPermiso(e.target.checked)} />
            <span>Confirmo que estas personas me dieron permiso para escribirles por WhatsApp y que no enviaré mensajes a quien me lo haya pedido. Quien responda «BAJA» no recibirá más formularios.</span>
          </label>
          {error && <Aviso tipo="error">{error}</Aviso>}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-ink-muted">{total} destinatarios</span>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost" onClick={onCerrar} disabled={enviando}>Cancelar</button>
              <button type="button" className="btn-primary" onClick={() => void enviar()} disabled={enviando || !permiso || total === 0 || !cupo.envio_activo}>
                {enviando ? 'Enviando…' : 'Enviar'}
              </button>
            </div>
          </div>
          {!cupo.envio_activo && <Aviso tipo="info">El envío por WhatsApp aún no está disponible. Puedes copiar el enlace y compartirlo.</Aviso>}
        </div>
      )}
    </Dialogo>
  )
}

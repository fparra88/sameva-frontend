import { ArrowLeft, EyeSlash } from '@phosphor-icons/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Spinner } from '../../components'
import { api, ApiError } from '../../lib/api'
import { fechaCorta, hora } from '../../lib/formato'
import { Aviso, Chip } from '../ui'
import {
  agregarRespuesta, contarSinResponder, descartarPaginaAjena, faltanRespuestas, fusionarPaginas, marcarOculto,
  ordenarHilo, reemplazarRespuestas, textoAviso,
  type RespondidoPor, type TikTokComentario, type TikTokHiloCompleto, type TikTokModeracion, type TikTokPaginaHilo,
  type TikTokRespuesta, type TikTokRespuestaPublicada,
} from './hilo'
import {
  DECISION_EN_PROCESO, ERROR_GENERICO, ERRORES_TIKTOK, HILO, ORIGEN_RESPUESTA, RESPONDIDO_POR, VISTA, textoDecision,
} from './textos'

interface Props {
  videoId: string
  titulo: string
  /** Responder y ocultar/mostrar (member, owner, superadmin con escritura vigente). */
  operar: boolean
  /** C17: si es falso, Responder solo aparece en comentarios de nivel superior. */
  responderARespuestas: boolean
  maxCaracteres: number
  /** Sube con cada evento en vivo del mismo video: recarga la primera página sin perder el filtro. */
  recarga: number
  onVolver: () => void
}

interface ErrorHilo { mensaje: string; codigo?: string }

export const mensajeDeError = (e: unknown): string => {
  if (!(e instanceof ApiError)) return ERROR_GENERICO
  return (e.codigo && ERRORES_TIKTOK[e.codigo]) || e.message || ERROR_GENERICO
}

const fechaHora = (iso: string | null) => (iso && !Number.isNaN(new Date(iso).getTime()) ? `${fechaCorta(iso)} ${hora(iso)}` : null)

type Modo = 'inicial' | 'mas' | 'silencioso'

export function HiloComentarios({ videoId, titulo, operar, responderARespuestas, maxCaracteres, recarga, onVolver }: Props) {
  const [comentarios, setComentarios] = useState<TikTokComentario[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [hayMas, setHayMas] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [cargandoMas, setCargandoMas] = useState(false)
  const [error, setError] = useState<ErrorHilo | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [desactualizado, setDesactualizado] = useState(false)
  const [filtro, setFiltro] = useState<'todos' | 'sin_responder'>('todos')
  const [reintento, setReintento] = useState(0)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [moderando, setModerando] = useState<string | null>(null)
  const [respondiendoA, setRespondiendoA] = useState<string | null>(null)
  const [textoRespuesta, setTextoRespuesta] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [errorRespuesta, setErrorRespuesta] = useState<string | null>(null)
  const [cargandoRespuestas, setCargandoRespuestas] = useState<string | null>(null)
  const [avisosRespuestas, setAvisosRespuestas] = useState<Record<string, string>>({})

  const videoRef = useRef(videoId)
  videoRef.current = videoId
  const control = useRef<AbortController | null>(null)
  const paginas = useRef(1)

  const pedir = useCallback(async (cursorPedido: string | null, modo: Modo) => {
    const id = videoId
    const ruta = `/tiktok/videos/${encodeURIComponent(id)}/comentarios${cursorPedido ? `?cursor=${encodeURIComponent(cursorPedido)}` : ''}`
    try {
      const bruta = await api<TikTokPaginaHilo>(ruta, { signal: control.current?.signal })
      // RF-13 CA12: una página que llega tarde de otro video no se pinta.
      const pagina = descartarPaginaAjena(videoRef.current, bruta)
      if (!pagina || id !== videoRef.current) return
      if (modo === 'inicial') {
        setComentarios(ordenarHilo(pagina.comentarios)); paginas.current = 1
      } else {
        setComentarios((previos) => fusionarPaginas(previos, pagina.comentarios))
        if (modo === 'mas') paginas.current += 1
      }
      if (modo !== 'silencioso' || paginas.current === 1) { setCursor(pagina.cursor); setHayMas(pagina.has_more) }
      setDesactualizado(pagina.desactualizado); setAviso(textoAviso(pagina.aviso)); setError(null)
    } catch (e) {
      if ((e as Error).name === 'AbortError' || id !== videoRef.current) return
      if (modo === 'inicial') setError({ mensaje: mensajeDeError(e), codigo: e instanceof ApiError ? e.codigo : undefined })
      else if (modo === 'mas') setErrorAccion(mensajeDeError(e))
    } finally {
      if (id === videoRef.current) { if (modo === 'inicial') setCargando(false); if (modo === 'mas') setCargandoMas(false) }
    }
  }, [videoId])

  // Cambio de video (o Reintentar): todo vuelve a empezar y lo que estaba en vuelo se aborta.
  useEffect(() => {
    const c = new AbortController()
    control.current = c
    setComentarios([]); setCursor(null); setHayMas(false); setError(null); setAviso(null); setDesactualizado(false)
    setFiltro('todos'); setErrorAccion(null); setRespondiendoA(null); setTextoRespuesta(''); setErrorRespuesta(null)
    setAvisosRespuestas({}); setCargando(true)
    paginas.current = 1
    void pedir(null, 'inicial')
    return () => c.abort()
  }, [pedir, reintento])

  // Evento en vivo del mismo video.
  useEffect(() => {
    if (recarga > 0) void pedir(null, 'silencioso')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recarga])

  const verMas = () => { if (!cursor) return; setCargandoMas(true); setErrorAccion(null); void pedir(cursor, 'mas') }

  const abrirRespuesta = (id: string) => { setRespondiendoA(id); setTextoRespuesta(''); setErrorRespuesta(null) }
  const cerrarRespuesta = () => { setRespondiendoA(null); setTextoRespuesta(''); setErrorRespuesta(null) }

  const enviarRespuesta = async () => {
    const padre = respondiendoA
    const texto = textoRespuesta.trim()
    if (!padre || !texto || texto.length > maxCaracteres || enviando) return
    const id = videoId
    setEnviando(true); setErrorRespuesta(null)
    try {
      const r = await api<TikTokRespuestaPublicada>(`/tiktok/comentarios/${encodeURIComponent(padre)}/responder`, {
        method: 'POST', body: { video_id: id, texto },
      })
      if (id !== videoRef.current) return
      const nueva: TikTokRespuesta = {
        comment_id: r.respuesta.comment_id ?? `local-${Date.now()}`, texto: r.respuesta.texto, autor_nombre: null,
        creado_tiktok: r.respuesta.creada_en, like_count: null, reply_count: null, oculto: false,
        origen: r.respuesta.origen, respuestas: [],
      }
      setComentarios((previos) => agregarRespuesta(previos, padre, nueva, (r.respondido_por ?? 'equipo') as RespondidoPor))
      cerrarRespuesta()
    } catch (e) {
      if (id === videoRef.current) setErrorRespuesta(mensajeDeError(e))
    } finally { setEnviando(false) }
  }

  const moderar = async (comentarioId: string, oculto: boolean) => {
    const id = videoId
    setModerando(comentarioId); setErrorAccion(null)
    try {
      const r = await api<TikTokModeracion>(`/tiktok/comentarios/${encodeURIComponent(comentarioId)}/moderacion`, {
        method: 'POST', body: { video_id: id, accion: oculto ? 'ocultar' : 'mostrar' },
      })
      if (id === videoRef.current) setComentarios((previos) => marcarOculto(previos, comentarioId, r.oculto))
    } catch (e) {
      if (id === videoRef.current) setErrorAccion(mensajeDeError(e))
    } finally { setModerando(null) }
  }

  const verTodasRespuestas = async (comentarioId: string) => {
    const id = videoId
    setCargandoRespuestas(comentarioId); setErrorAccion(null)
    try {
      const r = await api<TikTokHiloCompleto>(`/tiktok/comentarios/${encodeURIComponent(comentarioId)}/respuestas`)
      if (id !== videoRef.current || r.video_id !== videoRef.current) return
      setComentarios((previos) => reemplazarRespuestas(previos, comentarioId, r.respuestas))
      const texto = r.desactualizado ? `${HILO.desactualizado} ${textoAviso(r.aviso) ?? ''}`.trim() : null
      setAvisosRespuestas((previos) => {
        const siguiente = { ...previos }
        if (texto) siguiente[comentarioId] = texto
        else delete siguiente[comentarioId]
        return siguiente
      })
    } catch (e) {
      if (id === videoRef.current) setErrorAccion(mensajeDeError(e))
    } finally { setCargandoRespuestas(null) }
  }

  const sinResponder = contarSinResponder(comentarios)
  const visibles = filtro === 'sin_responder' ? comentarios.filter((c) => c.respondido_por === 'ninguno') : comentarios

  const acciones = (id: string, oculto: boolean, puedeResponder: boolean) => operar && (
    <div className="mt-2 flex flex-wrap gap-2">
      {puedeResponder && respondiendoA !== id && (
        <button type="button" className="btn-ghost min-h-9 px-3 text-xs" onClick={() => abrirRespuesta(id)}>{HILO.responder}</button>
      )}
      <button type="button" className="btn-ghost min-h-9 px-3 text-xs" disabled={moderando === id} onClick={() => void moderar(id, !oculto)}>
        {oculto ? HILO.mostrar : HILO.ocultar}
      </button>
    </div>
  )

  const formulario = (id: string) => {
    if (respondiendoA !== id) return null
    const largo = textoRespuesta.trim().length
    const invalido = largo === 0 || largo > maxCaracteres
    return (
      <div className="mt-2 space-y-2">
        <textarea aria-label={HILO.etiquetaRespuesta} value={textoRespuesta} rows={3} disabled={enviando}
          onChange={(e) => setTextoRespuesta(e.target.value)}
          className="w-full min-w-0 rounded-xl border border-line bg-surface p-3 text-sm outline-none transition focus:border-primary" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`text-xs ${largo > maxCaracteres ? 'font-semibold text-danger' : 'text-ink-muted'}`}>{`${largo}/${maxCaracteres}`}</span>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost min-h-9 px-3" onClick={cerrarRespuesta} disabled={enviando}>{HILO.cancelar}</button>
            <button type="button" className="btn-primary min-h-9 px-3" onClick={() => void enviarRespuesta()} disabled={invalido || enviando}>
              {enviando ? HILO.enviando : HILO.enviar}
            </button>
          </div>
        </div>
        {errorRespuesta && <Aviso tipo="error">{errorRespuesta}</Aviso>}
      </div>
    )
  }

  const pintarRespuesta = (r: TikTokRespuesta, nivel: number) => (
    <li key={r.comment_id} className={`min-w-0 border-l-2 border-line pl-2 ${nivel > 1 ? '' : 'sm:pl-3'}`}>
      <Cabecera autor={r.autor_nombre} fecha={r.creado_tiktok} likes={r.like_count} oculto={r.oculto} />
      {ORIGEN_RESPUESTA[r.origen] && <p className="mt-0.5 text-xs font-semibold text-primary">{ORIGEN_RESPUESTA[r.origen]}</p>}
      <p className="mt-1 whitespace-pre-wrap break-words text-sm">{r.texto}</p>
      {acciones(r.comment_id, r.oculto, responderARespuestas)}
      {formulario(r.comment_id)}
      {r.respuestas.length > 0 && <ul className="mt-2 space-y-3">{r.respuestas.map((x) => pintarRespuesta(x, nivel + 1))}</ul>}
    </li>
  )

  const pintarComentario = (c: TikTokComentario) => {
    const nota = c.respondido_por === 'ninguno' && c.decision
      ? (DECISION_EN_PROCESO.has(c.decision.estado) ? HILO.agentePreparando : textoDecision(c.decision.estado, c.decision.motivo))
      : null
    return (
      <li key={c.comment_id} className="min-w-0 rounded-xl border border-line bg-surface p-3">
        <Cabecera autor={c.autor_nombre} fecha={c.creado_tiktok} likes={c.like_count} oculto={c.oculto} />
        <p className="mt-1.5 whitespace-pre-wrap break-words text-sm">{c.texto}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Chip tono={c.respondido_por === 'ninguno' ? 'aviso' : 'ok'}>{RESPONDIDO_POR[c.respondido_por] ?? RESPONDIDO_POR.ninguno}</Chip>
        </div>
        {nota && <p className="mt-1.5 text-xs text-ink-muted">{nota}</p>}
        {acciones(c.comment_id, c.oculto, true)}
        {formulario(c.comment_id)}
        {c.respuestas.length > 0 && <ul className="mt-3 space-y-3">{c.respuestas.map((r) => pintarRespuesta(r, 1))}</ul>}
        {faltanRespuestas(c) && (
          <button type="button" className="btn-ghost mt-3 min-h-9 px-3 text-xs" disabled={cargandoRespuestas === c.comment_id}
            onClick={() => void verTodasRespuestas(c.comment_id)}>
            {cargandoRespuestas === c.comment_id ? HILO.cargandoRespuestas : HILO.verTodasRespuestas}
          </button>
        )}
        {avisosRespuestas[c.comment_id] && <div className="mt-2"><Aviso tipo="info">{avisosRespuestas[c.comment_id]}</Aviso></div>}
      </li>
    )
  }

  return (
    <section aria-label={HILO.region} className="min-w-0 space-y-3">
      <div className="flex min-w-0 items-center gap-2">
        <button type="button" className="btn-ghost size-9 shrink-0 px-0 lg:hidden" onClick={onVolver} aria-label={VISTA.volverAVideos}>
          <ArrowLeft size={16} aria-hidden />
        </button>
        <h2 className="min-w-0 break-words font-semibold">{titulo}</h2>
      </div>

      {cargando && <Spinner label={HILO.cargando} />}
      {error && (
        <div className="space-y-2">
          <Aviso tipo="error">{error.mensaje}</Aviso>
          <button type="button" className="btn-ghost min-h-9 px-3" onClick={() => setReintento((n) => n + 1)}>{VISTA.reintentar}</button>
        </div>
      )}
      {desactualizado && <Aviso tipo="info">{`${HILO.desactualizado}${aviso ? ` ${aviso}.` : ''}`}</Aviso>}
      {errorAccion && <Aviso tipo="error">{errorAccion}</Aviso>}

      {!cargando && !error && (
        <>
          {comentarios.length > 0 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar comentarios">
              <button type="button" aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')}
                className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${filtro === 'todos' ? 'border-primary bg-primary-soft text-primary' : 'border-line text-ink-muted'}`}>
                {HILO.todos}
              </button>
              <button type="button" aria-pressed={filtro === 'sin_responder'} onClick={() => setFiltro('sin_responder')}
                className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${filtro === 'sin_responder' ? 'border-primary bg-primary-soft text-primary' : 'border-line text-ink-muted'}`}>
                {`${HILO.sinResponder} (${sinResponder})`}
              </button>
            </div>
          )}
          {comentarios.length === 0 && <p className="card p-6 text-center text-sm text-ink-muted">{HILO.vacio}</p>}
          {comentarios.length > 0 && visibles.length === 0 && <p className="card p-6 text-center text-sm text-ink-muted">{HILO.filtroVacio}</p>}
          {visibles.length > 0 && <ul className="space-y-3">{visibles.map(pintarComentario)}</ul>}
          {hayMas && (
            <button type="button" className="btn-ghost min-h-9 w-full px-3" onClick={verMas} disabled={cargandoMas}>
              {cargandoMas ? HILO.cargandoMas : HILO.verMas}
            </button>
          )}
        </>
      )}
    </section>
  )
}

/** Nombre visible, fecha, «likes» y estado visible/oculto. Sin avatares de terceros (RF-27 CA10). */
function Cabecera({ autor, fecha, likes, oculto }: { autor: string | null; fecha: string | null; likes: number | null; oculto: boolean }) {
  const cuando = fechaHora(fecha)
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <span className="min-w-0 break-words text-sm font-semibold">{autor?.trim() || HILO.usuarioAnonimo}</span>
      {cuando && <span className="text-xs text-ink-muted">{cuando}</span>}
      {likes !== null && <span className="text-xs text-ink-muted">{`${likes} ${likes === 1 ? 'like' : 'likes'}`}</span>}
      {oculto ? <Chip tono="aviso"><EyeSlash size={12} aria-hidden />{HILO.oculto}</Chip> : <Chip>{HILO.visible}</Chip>}
    </div>
  )
}

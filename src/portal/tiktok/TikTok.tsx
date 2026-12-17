import { MusicNotes } from '@phosphor-icons/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Spinner } from '../../components'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { esDeNegocio } from '../../lib/roles'
import { useEvento } from '../../lib/tiempoReal'
import type { TikTokEstado, TikTokEstadoConPlan } from '../../lib/tipos'
import { useApi } from '../../lib/useApi'
import { Aviso } from '../ui'
import { HiloComentarios, mensajeDeError } from './HiloComentarios'
import { textoAviso, type TikTokPaginaVideos, type TikTokVideo } from './hilo'
import { ListaVideos } from './ListaVideos'
import { puedeConfigurar, puedeOperar } from './permisos'
import { ProbarAgenteTikTok } from './ProbarAgenteTikTok'
import {
  HILO, MOTIVO_ATENCION_GENERICO, MOTIVOS_ATENCION, RUTA_CANALES, RUTA_SUSCRIPCION, TEXTO_MEJORAR_PLAN, TEXTO_SIN_PLAN, VISTA,
} from './textos'

/** Los eventos en vivo llegan en ráfagas: se juntan en una sola recarga cada tanto. */
export const ESPERA_EVENTOS_MS = 400

interface EventoTikTok { video_id?: string; comment_id?: string }

/**
 * Vista `/portal/tiktok` (RF-27): videos de la cuenta, hilo de comentarios del video elegido, Responder/Ocultar/Mostrar
 * y «Probar agente». El servidor decide todo (plan, cuenta, rol); aquí solo se espeja para no ofrecer lo que la API rechaza.
 */
export default function TikTok() {
  const { usuario } = useAuth()
  const negocio = esDeNegocio(usuario)
  const estadoApi = useApi<TikTokEstado>(negocio ? '/tiktok/estado' : null)
  if (!negocio) return <Navigate to="/portal" replace />

  const d = estadoApi.datos
  const ahora = new Date()
  const probar = puedeConfigurar(usuario, ahora) && d?.incluido_en_plan === true

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-32 pt-8 sm:px-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted"><MusicNotes size={22} weight="fill" aria-hidden /></span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold sm:text-3xl">{VISTA.titulo}</h1>
            <p className="text-sm text-ink-muted">{VISTA.subtitulo}</p>
          </div>
        </div>
        {probar && <ProbarAgenteTikTok />}
      </div>

      {estadoApi.cargando && !d && <Spinner />}
      {estadoApi.error && (
        <div className="space-y-2">
          <Aviso tipo="error">{estadoApi.error.message}</Aviso>
          <button type="button" className="btn-ghost min-h-9 px-3" onClick={() => estadoApi.recargar()}>{VISTA.reintentar}</button>
        </div>
      )}

      {d && !d.incluido_en_plan && (
        <div className="card space-y-2 p-6">
          <p className="font-semibold">{TEXTO_SIN_PLAN}</p>
          <p className="text-sm text-ink-muted">{TEXTO_MEJORAR_PLAN}</p>
          <Link to={RUTA_SUSCRIPCION} className="btn-ghost min-h-9 px-3">Mejorar plan</Link>
        </div>
      )}

      {d?.incluido_en_plan && !d.cuenta && (
        <div className="card space-y-2 p-6">
          <p className="font-semibold">{VISTA.sinVincular}</p>
          <p className="text-sm text-ink-muted">{VISTA.sinVincularAyuda}</p>
          <Link to={RUTA_CANALES} className="btn-primary min-h-9 px-3">{VISTA.irACanales}</Link>
        </div>
      )}

      {d?.incluido_en_plan && d.cuenta && <VistaCuenta d={d} operar={puedeOperar(usuario, ahora)} />}
    </div>
  )
}

/** Junta la primera página nueva con lo que ya hay: actualiza contadores y suma los videos nuevos al principio. */
function fusionarVideos(previos: TikTokVideo[], nuevos: TikTokVideo[]): TikTokVideo[] {
  const porId = new Map(nuevos.map((v) => [v.video_id, v]))
  const conocidos = new Set(previos.map((v) => v.video_id))
  return [...nuevos.filter((v) => !conocidos.has(v.video_id)), ...previos.map((v) => porId.get(v.video_id) ?? v)]
}

function VistaCuenta({ d, operar }: { d: TikTokEstadoConPlan; operar: boolean }) {
  const [videos, setVideos] = useState<TikTokVideo[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [hayMas, setHayMas] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [cargandoMas, setCargandoMas] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [desactualizado, setDesactualizado] = useState(false)
  const [reintento, setReintento] = useState(0)
  const [elegido, setElegido] = useState<string | null>(null)
  const [recargaHilo, setRecargaHilo] = useState(0)

  const elegidoRef = useRef<string | null>(null)
  elegidoRef.current = elegido
  const pendientes = useRef(new Set<string>())
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    const c = new AbortController()
    setCargando(true); setError(null)
    api<TikTokPaginaVideos>('/tiktok/videos', { signal: c.signal })
      .then((p) => {
        setVideos(p.videos); setCursor(p.cursor); setHayMas(p.has_more)
        setDesactualizado(p.desactualizado); setAviso(textoAviso(p.aviso))
      })
      .catch((e) => { if ((e as Error).name !== 'AbortError') setError(mensajeDeError(e)) })
      .finally(() => { if (!c.signal.aborted) setCargando(false) })
    return () => c.abort()
  }, [reintento])

  const verMasVideos = async () => {
    if (!cursor) return
    setCargandoMas(true)
    try {
      const p = await api<TikTokPaginaVideos>(`/tiktok/videos?cursor=${encodeURIComponent(cursor)}`)
      setVideos((previos) => [...previos, ...p.videos.filter((v) => !previos.some((x) => x.video_id === v.video_id))])
      setCursor(p.cursor); setHayMas(p.has_more)
    } catch (e) { setError(mensajeDeError(e)) } finally { setCargandoMas(false) }
  }

  /** Solo contadores y videos nuevos de la primera página; un fallo se ignora (la vista ya tiene datos). */
  const refrescarContadores = useCallback(async () => {
    try {
      const p = await api<TikTokPaginaVideos>('/tiktok/videos')
      setVideos((previos) => fusionarVideos(previos, p.videos))
    } catch {
      // Sin cambios: la vista ya tiene datos y el próximo evento lo reintenta.
    }
  }, [])

  const alEvento = (evento: EventoTikTok) => {
    if (evento?.video_id) pendientes.current.add(evento.video_id)
    if (temporizador.current) return
    temporizador.current = setTimeout(() => {
      temporizador.current = undefined
      const delElegido = elegidoRef.current !== null && pendientes.current.has(elegidoRef.current)
      pendientes.current.clear()
      void refrescarContadores()
      // RF-11 CA5/CA6: solo el video abierto recarga su hilo; los demás solo actualizan contadores.
      if (delElegido) setRecargaHilo((n) => n + 1)
    }, ESPERA_EVENTOS_MS)
  }
  useEvento<EventoTikTok>('tiktok_comentario_nuevo', alEvento)
  useEvento<EventoTikTok>('tiktok_comentario_actualizado', alEvento)
  useEffect(() => () => clearTimeout(temporizador.current), [])

  const elegir = (id: string) => { setElegido(id); setRecargaHilo(0) }
  const video = videos.find((v) => v.video_id === elegido)
  const info = d.estado === 'requiere_atencion' ? (MOTIVOS_ATENCION[d.motivo_atencion ?? ''] ?? MOTIVO_ATENCION_GENERICO) : null

  return (
    <div className="space-y-4">
      {info && (
        <div className="space-y-2">
          <Aviso tipo="error">{info.motivo}</Aviso>
          <Link to={RUTA_CANALES} className="btn-ghost min-h-9 px-3">{VISTA.atencionAccion}</Link>
        </div>
      )}
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className={`min-w-0 space-y-3 ${elegido ? 'hidden lg:block' : ''}`}>
          <h2 className="font-semibold">{VISTA.videos}</h2>
          {cargando && <Spinner label={VISTA.cargandoVideos} />}
          {error && (
            <div className="space-y-2">
              <Aviso tipo="error">{error}</Aviso>
              <button type="button" className="btn-ghost min-h-9 px-3" onClick={() => setReintento((n) => n + 1)}>{VISTA.reintentar}</button>
            </div>
          )}
          {desactualizado && <Aviso tipo="info">{`${HILO.desactualizado}${aviso ? ` ${aviso}.` : ''}`}</Aviso>}
          {!cargando && !error && videos.length === 0 && <p className="card p-6 text-center text-sm text-ink-muted">{VISTA.sinVideos}</p>}
          {videos.length > 0 && (
            <ListaVideos videos={videos} seleccionado={elegido} onElegir={elegir} hayMas={hayMas} cargandoMas={cargandoMas} onMas={() => void verMasVideos()} />
          )}
        </div>
        <div className={`min-w-0 ${elegido ? '' : 'hidden lg:block'}`}>
          {elegido ? (
            <HiloComentarios
              videoId={elegido} titulo={video?.titulo?.trim() || VISTA.sinTitulo} operar={operar}
              responderARespuestas={d.responder_a_respuestas} maxCaracteres={d.max_caracteres_respuesta}
              recarga={recargaHilo} onVolver={() => setElegido(null)} />
          ) : (
            <p className="card p-6 text-center text-sm text-ink-muted">{VISTA.elegirVideo}</p>
          )}
        </div>
      </div>
    </div>
  )
}

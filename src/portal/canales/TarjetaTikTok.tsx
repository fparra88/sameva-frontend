import { ArrowClockwise, MusicNotes, X } from '@phosphor-icons/react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Spinner } from '../../components'
import { api, ApiError } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { fechaCorta } from '../../lib/formato'
import { esDeNegocio, esGerencia } from '../../lib/roles'
import type { TikTokDesconexion, TikTokEstado, TikTokEstadoConPlan } from '../../lib/tipos'
import { useApi } from '../../lib/useApi'
import { BorrarDatosTikTok } from '../tiktok/BorrarDatosTikTok'
import { puedeConfigurar } from '../tiktok/permisos'
import {
  AVISO_DMS_TIKTOK, AVISO_REVOCAR_EN_TIKTOK, DESCONEXION, DESCRIPCION_TARJETA, MENSAJE_VINCULACION, MENSAJE_VINCULACION_GENERICO,
  MOTIVO_ATENCION_GENERICO, MOTIVOS_ATENCION, RETORNO, RUTA_SUSCRIPCION, RUTA_VISTA_TIKTOK, TEXTO_INTERRUPTOR_COSTO,
  TEXTO_MEJORAR_PLAN, TEXTO_NO_DISPONIBLE, TEXTO_PENDIENTE, TEXTO_SIN_PLAN, TEXTO_SIN_VINCULAR, TITULO_TARJETA,
} from '../tiktok/textos'
import { Aviso, Chip, Dialogo } from '../ui'

export const INTERVALO_RETORNO_MS = 3_000
export const ESPERA_RETORNO_MS = 90_000
const ERROR_INICIAR = 'No pudimos iniciar la vinculación con TikTok. Inténtalo de nuevo en unos minutos.'

const mensajeError = (e: unknown, respaldo: string) => (e instanceof ApiError ? e.message : respaldo)

/**
 * Tarjeta de TikTok en Canales (RF-28). El servidor decide todo (plan, canal, cuenta, rol); aquí solo se
 * espeja para no ofrecer botones que la API rechazaría. Ningún parámetro de la URL decide el resultado.
 */
export function TarjetaTikTok() {
  const { usuario } = useAuth()
  const estadoApi = useApi<TikTokEstado>('/tiktok/estado')
  const [params, setParams] = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [aDesconectar, setADesconectar] = useState(false)
  const [forzado, setForzado] = useState<boolean | null>(null)
  const recargar = estadoApi.recargar

  const configurar = puedeConfigurar(usuario, new Date())
  const retorno = params.get('tiktok') === 'retorno' && configurar

  const iniciarVinculacion = async () => {
    setError(null); setAviso(null); setOcupado('vincular')
    try {
      const r = await api<{ auth_url: string }>('/tiktok/vincular', { method: 'POST' })
      // La dirección la fija el servidor, pero solo se sigue si es https.
      if (typeof r?.auth_url === 'string' && r.auth_url.startsWith('https://')) { window.location.assign(r.auth_url); return }
      setError(ERROR_INICIAR)
    } catch (e) { setError(mensajeError(e, ERROR_INICIAR)) }
    setOcupado(null)
  }

  const ejecutar = async (id: string, accion: () => Promise<void>, respaldo: string) => {
    setError(null); setAviso(null); setOcupado(id)
    try { await accion() } catch (e) { setError(mensajeError(e, respaldo)) } finally { setOcupado(null) }
  }
  const reintentarRegistro = () => ejecutar('registro', async () => {
    await api('/tiktok/webhook/reintentar', { method: 'POST' })
    setAviso('Registro de comentarios nuevos reintentado.'); recargar(true)
  }, 'No se pudo reintentar el registro.')
  const cambiarInterruptor = (activo: boolean) => ejecutar('agente', async () => {
    const r = await api<{ agente_activo: boolean }>('/tiktok/agente', { method: 'PUT', body: { activo } })
    setForzado(r?.agente_activo ?? activo)
  }, 'No se pudo cambiar el interruptor del agente.')
  const confirmarDesconexion = () => ejecutar('desconectar', async () => {
    const r = await api<TikTokDesconexion>('/tiktok/desconectar', { method: 'POST' })
    setADesconectar(false); setForzado(null)
    setAviso(r?.mensaje || AVISO_REVOCAR_EN_TIKTOK); recargar(true)
  }, 'No se pudo desconectar la cuenta de TikTok.')

  const cerrarRetorno = () => setParams({}, { replace: true })
  const d = estadoApi.datos

  return (
    <section className="card overflow-hidden" aria-labelledby="tt-t">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-ink"><MusicNotes size={18} weight="fill" aria-hidden /></span>
          <div className="min-w-0">
            <h2 id="tt-t" className="font-semibold">{TITULO_TARJETA}</h2>
            <p className="text-xs text-ink-muted">{DESCRIPCION_TARJETA}</p>
          </div>
        </div>
        {d?.incluido_en_plan && <ChipEstado d={d} />}
      </header>

      <div className="min-w-0 space-y-3 p-4">
        {estadoApi.cargando && !d && <Spinner />}
        {estadoApi.error && (
          <div className="space-y-2">
            <Aviso tipo="error">{estadoApi.error.message}</Aviso>
            <button type="button" className="btn-ghost min-h-9 px-3" onClick={() => recargar()}><ArrowClockwise size={14} aria-hidden /> Actualizar</button>
          </div>
        )}
        {error && <Aviso tipo="error">{error}</Aviso>}
        {aviso && <Aviso tipo="ok">{aviso}</Aviso>}
        {retorno && <RetornoTikTok onFinal={() => recargar(true)} onCerrar={cerrarRetorno} onReintentar={iniciarVinculacion} />}

        {d && !d.incluido_en_plan && (
          <div className="space-y-2">
            <p className="text-sm font-semibold">{TEXTO_SIN_PLAN}</p>
            <p className="text-sm text-ink-muted">{TEXTO_MEJORAR_PLAN}</p>
            <Link to={RUTA_SUSCRIPCION} className="btn-ghost min-h-9 px-3">Mejorar plan</Link>
          </div>
        )}

        {d?.incluido_en_plan && (
          <CuerpoConPlan
            d={d} configurar={configurar} gerencia={esGerencia(usuario)} negocio={esDeNegocio(usuario)}
            ocupado={ocupado} activoAgente={forzado ?? d.cuenta?.agente_activo ?? false}
            onVincular={iniciarVinculacion} onReintentarRegistro={reintentarRegistro}
            onInterruptor={cambiarInterruptor} onDesconectar={() => setADesconectar(true)}
            onBorrado={() => recargar(true)}
          />
        )}
      </div>

      <Dialogo abierto={aDesconectar} titulo={DESCONEXION.titulo} onCerrar={() => setADesconectar(false)} ocupado={ocupado === 'desconectar'}>
        <p className="mt-2 text-sm text-ink-muted">{DESCONEXION.explicacion}</p>
        <p className="mt-2 text-sm text-ink-muted">{AVISO_REVOCAR_EN_TIKTOK}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setADesconectar(false)} disabled={ocupado === 'desconectar'}>Cancelar</button>
          <button type="button" className="btn-primary !bg-danger" onClick={confirmarDesconexion} disabled={ocupado === 'desconectar'}>
            {ocupado === 'desconectar' ? 'Desconectando…' : 'Desconectar'}
          </button>
        </div>
      </Dialogo>
    </section>
  )
}

function ChipEstado({ d }: { d: TikTokEstadoConPlan }) {
  if (d.estado === 'requiere_atencion') return <Chip tono="aviso">requiere atención</Chip>
  if (d.estado === 'vinculada') return <Chip tono="ok">vinculada</Chip>
  if (d.estado === 'pendiente') return <Chip tono="info">pendiente</Chip>
  return d.disponible ? <Chip>sin vincular</Chip> : <Chip>no disponible</Chip>
}

interface PropsCuerpo {
  d: TikTokEstadoConPlan
  /** Owner/superadmin con permiso de escritura vigente. */
  configurar: boolean
  /** Owner/superadmin por rol (aunque «ver como» no deje escribir). */
  gerencia: boolean
  negocio: boolean
  ocupado: string | null
  activoAgente: boolean
  onVincular: () => void
  onReintentarRegistro: () => void
  onInterruptor: (activo: boolean) => void
  onDesconectar: () => void
  onBorrado: () => void
}

function CuerpoConPlan({ d, configurar, gerencia, negocio, ocupado, activoAgente, onVincular, onReintentarRegistro, onInterruptor, onDesconectar, onBorrado }: PropsCuerpo) {
  const cuenta = d.cuenta
  const atencion = d.estado === 'requiere_atencion'
  const info = atencion ? (MOTIVOS_ATENCION[d.motivo_atencion ?? ''] ?? MOTIVO_ATENCION_GENERICO) : null

  let situacion: ReactNode = null
  if (!cuenta) {
    situacion = <p className="text-sm text-ink-muted">{d.estado === 'pendiente' ? TEXTO_PENDIENTE : TEXTO_SIN_VINCULAR}</p>
  }

  return (
    <>
      {cuenta && (
        <div className="min-w-0">
          <p className="break-words font-semibold">{cuenta.nombre_visible?.trim() || 'Cuenta de TikTok'}</p>
          <p className="text-xs text-ink-muted">vinculada el {fechaCorta(cuenta.vinculada_en)}</p>
        </div>
      )}
      {situacion}
      {!d.disponible && <p className="text-sm text-ink-muted">{TEXTO_NO_DISPONIBLE}</p>}
      {info && <Aviso tipo="error">{info.motivo}</Aviso>}

      {gerencia && cuenta && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-line p-3">
          <div className="min-w-0">
            <p id="tt-agente" className="text-sm font-semibold">Respuesta automática del agente</p>
            <p className="break-words text-xs text-ink-muted">
              {TEXTO_INTERRUPTOR_COSTO}{cuenta.nombre_visible?.trim() ? ` «${cuenta.nombre_visible.trim()}»` : ''}.
            </p>
          </div>
          <button type="button" role="switch" aria-checked={activoAgente} aria-labelledby="tt-agente"
            disabled={!configurar || ocupado !== null} onClick={() => onInterruptor(!activoAgente)}
            className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${activoAgente ? 'bg-primary' : 'bg-ink-muted/40'}`}>
            <span className={`absolute left-0.5 top-0.5 size-6 rounded-full bg-white shadow transition-transform ${activoAgente ? 'translate-x-5' : ''}`} />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {negocio && cuenta && <Link to={RUTA_VISTA_TIKTOK} className="btn-primary min-h-9 px-3">Ver comentarios</Link>}
        {configurar && !cuenta && (
          <button type="button" className="btn-primary" onClick={onVincular} disabled={!d.disponible || ocupado !== null}
            title={!d.disponible ? TEXTO_NO_DISPONIBLE : undefined}>
            {ocupado === 'vincular' ? 'Abriendo TikTok…' : d.estado === 'pendiente' ? 'Volver a vincular' : 'Vincular cuenta de TikTok'}
          </button>
        )}
        {configurar && cuenta && info?.accion === 'revincular' && (
          <button type="button" className="btn-primary" onClick={onVincular} disabled={!d.disponible || ocupado !== null}
            title={!d.disponible ? TEXTO_NO_DISPONIBLE : undefined}>
            {ocupado === 'vincular' ? 'Abriendo TikTok…' : 'Volver a vincular'}
          </button>
        )}
        {configurar && cuenta && (
          <button type="button" className="btn-ghost min-h-9 px-3" onClick={onReintentarRegistro} disabled={ocupado !== null}>
            {ocupado === 'registro' ? 'Reintentando…' : 'Reintentar registro'}
          </button>
        )}
        {configurar && cuenta && (
          <button type="button" className="btn-ghost min-h-9 px-3 hover:text-danger" onClick={onDesconectar} disabled={ocupado !== null}>Desconectar</button>
        )}
      </div>

      {configurar && !cuenta && <BorrarDatosTikTok onBorrado={onBorrado} />}

      {/* Aviso fijo (RF-25): sin cierre, sin enlace, sin acción de DM, sin fecha. Desaparece solo con DMs activos. */}
      {d.mensajes_directos !== 'activos' && <Aviso tipo="info">{AVISO_DMS_TIKTOK}</Aviso>}
    </>
  )
}

type Resultado =
  | { tipo: 'terminando' }
  | { tipo: 'vinculada' | 'ya_vinculada' | 'cancelada' | 'sin_sesion' | 'agotada' }
  | { tipo: 'no_se_pudo'; detalle: string }
  | { tipo: 'error'; mensaje: string; reintentable: boolean }

/** Lee el estado que devuelve `POST /tiktok/confirmar`. Solo mira la sesión que el servidor cerró, nunca la URL. */
function resolverRetorno(e: TikTokEstado): Resultado {
  if (!e.incluido_en_plan) return { tipo: 'error', mensaje: TEXTO_SIN_PLAN, reintentable: false }
  const s = e.sesion
  if (s?.estado === 'pendiente') return { tipo: 'terminando' }
  if (s?.estado === 'completada') return { tipo: s.resultado === 'propio' ? 'ya_vinculada' : 'vinculada' }
  if (s?.estado === 'fallida') return { tipo: 'no_se_pudo', detalle: MENSAJE_VINCULACION[s.codigo ?? ''] ?? MENSAJE_VINCULACION_GENERICO }
  if (s?.estado === 'cancelada' || s?.estado === 'expirada') return { tipo: 'cancelada' }
  if (e.estado === 'vinculada' || e.estado === 'requiere_atencion') return { tipo: 'vinculada' }
  return { tipo: 'sin_sesion' }
}

/**
 * Retorno de TikTok. Al montar confirma la vinculación en el servidor SIN enviar nada (ni cuerpo ni query) y
 * repite cada INTERVALO_RETORNO_MS hasta un estado final o ESPERA_RETORNO_MS.
 */
export function RetornoTikTok({ onFinal, onCerrar, onReintentar }: { onFinal: () => void; onCerrar: () => void; onReintentar: () => void }) {
  const [resultado, setResultado] = useState<Resultado>({ tipo: 'terminando' })

  useEffect(() => {
    let vivo = true
    let temporizador: ReturnType<typeof setTimeout> | undefined
    const inicio = Date.now()
    const terminar = (r: Resultado) => { setResultado(r); onFinal() }
    const intentar = async () => {
      try {
        const e = await api<TikTokEstado>('/tiktok/confirmar', { method: 'POST' })
        if (!vivo) return
        const r = resolverRetorno(e)
        if (r.tipo !== 'terminando') { terminar(r); return }
      } catch (err) {
        if (!vivo) return
        const codigo = err instanceof ApiError ? err.codigo : undefined
        const mensaje = (codigo && MENSAJE_VINCULACION[codigo]) || mensajeError(err, MENSAJE_VINCULACION_GENERICO)
        terminar({ tipo: 'error', mensaje, reintentable: codigo !== 'demasiados_intentos' && codigo !== 'tiktok_no_configurado' })
        return
      }
      if (Date.now() - inicio >= ESPERA_RETORNO_MS) { setResultado({ tipo: 'agotada' }); return }
      temporizador = setTimeout(() => { void intentar() }, INTERVALO_RETORNO_MS)
    }
    void intentar()
    return () => { vivo = false; if (temporizador) clearTimeout(temporizador) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const boton = <button type="button" className="btn-ghost mt-2 min-h-9 px-3" onClick={onReintentar}>Reintentar</button>
  let cuerpo: ReactNode
  switch (resultado.tipo) {
    case 'terminando': cuerpo = <Aviso tipo="info">{RETORNO.terminando}</Aviso>; break
    case 'vinculada': cuerpo = <Aviso tipo="ok">{RETORNO.vinculada}</Aviso>; break
    case 'ya_vinculada': cuerpo = <Aviso tipo="info">{RETORNO.yaVinculada}</Aviso>; break
    case 'cancelada': cuerpo = <div><Aviso tipo="error">{RETORNO.cancelada}</Aviso>{boton}</div>; break
    case 'sin_sesion': cuerpo = <div><Aviso tipo="error">{RETORNO.sinSesion}</Aviso>{boton}</div>; break
    case 'agotada': cuerpo = <div><Aviso tipo="error">{RETORNO.agotada}</Aviso>{boton}</div>; break
    case 'no_se_pudo':
      cuerpo = <div><Aviso tipo="error">{RETORNO.noSePudo}</Aviso><p className="mt-1 text-sm text-ink-muted">{resultado.detalle}</p>{boton}</div>
      break
    case 'error': cuerpo = <div><Aviso tipo="error">{resultado.mensaje}</Aviso>{resultado.reintentable && boton}</div>; break
  }

  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">{cuerpo}</div>
      <button type="button" className="btn-ghost size-9 shrink-0 px-0" onClick={onCerrar} aria-label="Cerrar aviso"><X size={16} /></button>
    </div>
  )
}

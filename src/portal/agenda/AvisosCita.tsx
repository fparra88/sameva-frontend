import { BellRinging } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../components'
import { api, ApiError, enModoSoporte } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { esGerencia } from '../../lib/roles'
import type { ConfigAvisos, EstadoPlantillaAviso, FuncionAviso } from '../../lib/tipos'
import { useApi } from '../../lib/useApi'
import { Aviso, Chip } from '../ui'

const TITULOS: Record<FuncionAviso['tipo'], { titulo: string; cuando: string }> = {
  recordatorio: { titulo: 'Recordatorio de cita', cuando: 'Se envía al cliente antes de su cita.' },
  cancelacion: { titulo: 'Aviso de cancelación', cuando: 'Se envía al cliente cuando su cita se cancela.' },
}

const ESTADOS: Record<EstadoPlantillaAviso, { texto: string; tono: 'gris' | 'ok' | 'aviso' | 'info' }> = {
  NO_CREADA: { texto: 'Sin crear', tono: 'gris' },
  PENDING: { texto: 'En revisión de Meta', tono: 'info' },
  APPROVED: { texto: 'Aprobada', tono: 'ok' },
  REJECTED: { texto: 'Rechazada por Meta', tono: 'aviso' },
  PAUSED: { texto: 'Pausada por Meta', tono: 'aviso' },
  DISABLED: { texto: 'Deshabilitada por Meta', tono: 'aviso' },
}

const mensaje = (e: unknown, r: string) => (e instanceof ApiError ? e.message : r)

/** Cuerpo de la oferta y de los interruptores; lo comparten el panel de Agenda y su aviso de oferta. */
export function useAvisosCita() {
  const lista = useApi<ConfigAvisos>('/avisos-cita/config')
  const { recargarUsuario } = useAuth()
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const ejecutar = async (peticion: () => Promise<ConfigAvisos>, ok?: string) => {
    setOcupado(true); setError(null); setAviso(null)
    try {
      const nueva = await peticion()
      setAviso(nueva.mensaje ?? ok ?? null)
      lista.recargar(true)
      // El banner del portal depende de /auth/yo (`oferta_avisos_cita_pendiente`).
      await recargarUsuario().catch(() => undefined)
    } catch (e) {
      setError(mensaje(e, 'No se pudo completar la acción.'))
      lista.recargar(true)
    } finally { setOcupado(false) }
  }

  return {
    lista, ocupado, error, aviso,
    responder: (accion: 'aceptar' | 'rechazar') =>
      ejecutar(() => api<ConfigAvisos>('/avisos-cita/oferta', { method: 'POST', body: { accion } })),
    cambiar: (tipo: FuncionAviso['tipo'], activo: boolean) =>
      ejecutar(() => api<ConfigAvisos>('/avisos-cita/config', { method: 'PATCH', body: { [`${tipo}_activo`]: activo } })),
  }
}

/**
 * Avisos de cita por WhatsApp: recordatorio y cancelación. Aceptar la oferta crea las plantillas en la cuenta de
 * WhatsApp del negocio (Meta las revisa); cada aviso se enciende o apaga por separado.
 */
export function AvisosCita() {
  const { usuario } = useAuth()
  const puedeEscribir = esGerencia(usuario) && !enModoSoporte() && !usuario?.impersonado_por
  const { lista, ocupado, error, aviso, responder, cambiar } = useAvisosCita()
  const c = lista.datos

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <BellRinging size={22} className="mt-0.5 shrink-0 text-primary" aria-hidden />
        <p className="text-sm text-ink-muted">
          Mensajes automáticos de WhatsApp para tus clientes con cita. Usan plantillas que Meta debe aprobar; las enviamos
          desde tu número principal y las verás también en <Link to="/portal/cuenta?vista=plantillas" className="font-semibold text-primary underline underline-offset-2">Ajustes → Plantillas</Link>.
        </p>
      </div>

      {error && <Aviso tipo="error">{error}</Aviso>}
      {aviso && <Aviso tipo="ok">{aviso}</Aviso>}
      {lista.error && <Aviso tipo="error">{lista.error.message}</Aviso>}

      {lista.cargando && !c ? <div className="p-8 text-center"><Spinner label="Cargando avisos" /></div> : c && (
        <>
          {!c.numero_emisor_ok && (
            <Aviso tipo="info">
              Para enviar estos avisos necesitas un número principal de WhatsApp activo y con la configuración completa.{' '}
              <Link to="/portal/canales" className="font-semibold underline underline-offset-2">Ir a Canales</Link>
            </Aviso>
          )}
          {!puedeEscribir && <p className="text-sm text-ink-muted">Solo el dueño o la gerencia del negocio puede activar o apagar estos avisos.</p>}

          {c.oferta === 'pendiente' && (
            <section className="card space-y-3 p-5">
              <h2 className="text-lg font-semibold">Avisa a tus clientes de sus citas</h2>
              <p className="text-sm text-ink-muted">
                Crearemos dos plantillas de WhatsApp (recordatorio y cancelación) en tu cuenta y las activaremos. Se enviarán en cuanto Meta las apruebe.
              </p>
              {puedeEscribir && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-primary" disabled={ocupado || !c.numero_emisor_ok} onClick={() => responder('aceptar')}>{ocupado ? 'Creando…' : 'Activar avisos'}</button>
                  <button type="button" className="btn-ghost" disabled={ocupado} onClick={() => responder('rechazar')}>Ahora no</button>
                </div>
              )}
            </section>
          )}

          {c.oferta === 'rechazada' && puedeEscribir && (
            <Aviso tipo="info">Los avisos están desactivados. Enciende el que quieras abajo cuando lo necesites.</Aviso>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {c.funciones.map((f) => {
              const est = ESTADOS[f.estado_plantilla] ?? ESTADOS.NO_CREADA
              const t = TITULOS[f.tipo]
              const bloqueaActivar = !f.activa && !c.numero_emisor_ok
              return (
                <section key={f.tipo} className="card space-y-3 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{t.titulo}</h3>
                      <p className="text-xs text-ink-muted">{t.cuando}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip tono={f.activa ? 'ok' : 'gris'}>{f.activa ? 'Activo' : 'Apagado'}</Chip>
                      <Chip tono={est.tono}>{est.texto}</Chip>
                    </div>
                  </div>
                  <blockquote className="whitespace-pre-line rounded-xl bg-muted/60 p-3 text-sm">{f.texto}</blockquote>
                  {f.motivo_rechazo && <Aviso tipo="error">Meta indicó: {f.motivo_rechazo}</Aviso>}
                  {f.activa && f.estado_plantilla !== 'APPROVED' && f.estado_plantilla !== 'NO_CREADA' && (
                    <p className="text-xs text-ink-muted">Se enviará solo cuando Meta apruebe la plantilla «{f.nombre}».</p>
                  )}
                  {puedeEscribir && (
                    <button type="button" className={f.activa ? 'btn-ghost' : 'btn-primary'} disabled={ocupado || bloqueaActivar}
                      onClick={() => cambiar(f.tipo, !f.activa)}>
                      {f.activa ? 'Apagar' : f.estado_plantilla === 'NO_CREADA' ? 'Crear y activar' : 'Activar'}
                    </button>
                  )}
                </section>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

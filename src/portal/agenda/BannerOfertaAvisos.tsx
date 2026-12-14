import { BellRinging } from '@phosphor-icons/react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { esGerencia } from '../../lib/roles'

/**
 * Invitación permanente mientras el negocio tiene el calendario activo y no ha decidido sobre los avisos de cita
 * (recordatorio y cancelación por WhatsApp). Solo la ve quien puede decidir; el panel de Agenda hace el resto.
 */
export function BannerOfertaAvisos() {
  const { usuario } = useAuth()
  const { pathname, search } = useLocation()
  const aplica = esGerencia(usuario) && !usuario?.impersonado_por && !usuario?.onboarding_pendiente
  if (!aplica || !usuario?.oferta_avisos_cita_pendiente) return null
  // En el propio panel la oferta ya está a la vista.
  if (pathname === '/portal/agenda' && search.includes('avisos')) return null

  return (
    <div role="status" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-accent-soft px-4 py-2 text-center text-sm font-medium text-accent">
      <BellRinging size={18} aria-hidden />
      <span className="min-w-0 break-words">Avisa a tus clientes por WhatsApp de sus citas: recordatorio y cancelación automáticos.</span>
      <Link to="/portal/agenda?vista=avisos" className="font-bold underline underline-offset-2">Revisar</Link>
    </div>
  )
}

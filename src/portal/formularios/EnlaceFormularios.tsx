import { ClipboardText } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import type { CupoFormularios } from '../../lib/tipos'
import { useApi } from '../../lib/useApi'

/** Tarjeta de Herramientas hacia Formularios. Solo aparece si la plataforma habilitó el servicio al negocio (si no, la API da 403). */
export function EnlaceFormularios() {
  const cupo = useApi<CupoFormularios>('/formularios/cupo')
  if (!cupo.datos) return null
  return (
    <Link to="/portal/formularios" className="card flex items-center gap-3 p-4 hover:bg-muted">
      <ClipboardText size={22} aria-hidden />
      <span className="min-w-0">
        <span className="block font-semibold">Formularios</span>
        <span className="block text-sm text-ink-muted">Crea formularios y envíalos por WhatsApp · {cupo.datos.restante} mensajes disponibles este mes</span>
      </span>
    </Link>
  )
}

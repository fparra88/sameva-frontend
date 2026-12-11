import { WhatsappLogo } from '@phosphor-icons/react'
import { useLocation } from 'react-router-dom'
import { waLink } from '../lib/contenido'
import { metaDeRuta } from '../seo/rutas'

const MENSAJE = 'Hola, quiero información sobre OperativAI.'

/**
 * Enlace del botón. `VITE_WHATSAPP_NEGOCIO_URL` (p. ej. https://wa.me/52XXXXXXXXXX?text=… o el
 * enlace corto de WhatsApp Business) manda; si falta o no es https, se usa el número de ventas de contenido.ts.
 */
export function enlaceWhatsappFlotante(valor: string | undefined = import.meta.env.VITE_WHATSAPP_NEGOCIO_URL): string {
  const v = (valor ?? '').trim()
  try {
    if (v && new URL(v).protocol === 'https:') return v
  } catch { /* URL inválida: cae al respaldo */ }
  return waLink(MENSAJE)
}

/** Botón pulsante de WhatsApp en las páginas públicas (nunca en /portal, /gerencia ni rutas privadas). */
export function WhatsappFlotante() {
  const { pathname } = useLocation()
  if (!metaDeRuta(pathname)) return null
  return (
    <a
      href={enlaceWhatsappFlotante()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
      title="Escríbenos por WhatsApp"
      className="wa-flotante"
    >
      <WhatsappLogo size={30} weight="fill" aria-hidden />
    </a>
  )
}

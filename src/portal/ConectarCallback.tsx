import { useEffect } from 'react'
import { MENSAJE_OAUTH, type MensajeOAuth } from '../lib/metaOAuthDialog'

/**
 * Página que abre el popup de Meta al terminar el diálogo de OAuth: lee
 * code/state/error de la URL y se lo manda por postMessage a la ventana que
 * lo abrió (ver metaOAuthDialog.loginConCode), luego se cierra sola.
 */
export default function ConectarCallback() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const mensaje: MensajeOAuth = {
      tipo: MENSAJE_OAUTH,
      code: params.get('code') ?? undefined,
      state: params.get('state') ?? undefined,
      error: params.get('error') ?? undefined,
      errorDescripcion: params.get('error_description') ?? undefined,
    }
    window.opener?.postMessage(mensaje, window.location.origin)
    window.close()
  }, [])

  return (
    <div className="grid min-h-dvh place-items-center px-4 text-center text-sm text-ink-muted">
      Puedes cerrar esta ventana.
    </div>
  )
}

/**
 * WhatsApp Embedded Signup de Meta. El resultado llega por dos lados, en
 * cualquier orden: los ids por un evento `message` del SDK
 * (WA_EMBEDDED_SIGNUP) y el `code` por el callback de FB.login. El backend
 * canjea ese code por el token del negocio y caduca a los 5 minutos.
 */
import { cargarSdk } from './metaSdk'

const WA_CONFIG_ID = import.meta.env.VITE_META_WA_CONFIG_ID as string | undefined
export const META_WA_CONFIG_ID = WA_CONFIG_ID

/** Si el negocio deja la ventana abierta, no dejamos la promesa colgada para siempre. */
const TIMEOUT_MS = 15 * 60 * 1000

export interface ResultadoEmbeddedSignup { code: string; wabaId: string; phoneNumberId: string | null }
export type ModoConexionMeta = 'standard' | 'coexistence'

/**
 * Abre el Embedded Signup y espera el code y los ids. Resuelve null si el
 * negocio canceló.
 *
 * `modo: 'coexistence'` manda featureType=whatsapp_business_app_onboarding,
 * el único que Meta documenta para vincular un número que YA está activo en
 * la app de WhatsApp Business del celular; ahí Meta solo devuelve la WABA y
 * `phoneNumberId` llega null. `'standard'` es el alta normal, solo para la API.
 */
export async function conectarWhatsAppEmbeddedSignup(modo: ModoConexionMeta = 'standard'): Promise<ResultadoEmbeddedSignup | null> {
  if (!WA_CONFIG_ID) throw new Error('Falta VITE_META_WA_CONFIG_ID en la configuración del portal')

  const fb = await cargarSdk()

  return new Promise<ResultadoEmbeddedSignup | null>((resolve, reject) => {
    let terminado = false
    let code: string | null = null
    let ids: { wabaId: string; phoneNumberId: string | null } | null = null

    const limpiar = () => {
      terminado = true
      window.removeEventListener('message', alRecibirMensaje)
      clearTimeout(temporizador)
    }

    const completar = () => {
      if (terminado || !code || !ids) return
      limpiar()
      resolve({ code, ...ids })
    }

    function alRecibirMensaje(evento: MessageEvent) {
      if (terminado) return
      // El SDK manda este evento desde facebook.com, nunca desde nuestro origen.
      if (evento.origin !== 'https://www.facebook.com' && evento.origin !== 'https://web.facebook.com') return

      let datos: unknown
      try { datos = typeof evento.data === 'string' ? JSON.parse(evento.data) : evento.data }
      catch { return }
      if (!datos || typeof datos !== 'object') return

      const mensaje = datos as { type?: string; event?: string; data?: Record<string, unknown> }
      if (mensaje.type !== 'WA_EMBEDDED_SIGNUP') return

      if (mensaje.event === 'CANCEL') { limpiar(); resolve(null); return }

      // No se distingue por nombre de evento (Meta agrega variantes): basta
      // con la WABA. Que falte el número solo es válido en coexistencia.
      const wabaId = mensaje.data?.waba_id
      const phoneNumberId = mensaje.data?.phone_number_id
      if (typeof wabaId !== 'string') return
      if (typeof phoneNumberId !== 'string' && modo !== 'coexistence') {
        limpiar()
        reject(new Error('Meta no devolvió un número. Repite la conexión y agrega o elige uno.'))
        return
      }
      ids = { wabaId, phoneNumberId: typeof phoneNumberId === 'string' ? phoneNumberId : null }
      completar()
    }

    window.addEventListener('message', alRecibirMensaje)

    const temporizador = setTimeout(() => {
      limpiar()
      reject(new Error('La conexión con WhatsApp tardó demasiado. Intenta de nuevo.'))
    }, TIMEOUT_MS)

    fb.login(
      (respuesta) => {
        if (terminado) return
        const recibido = respuesta.authResponse?.code
        // Sin code no hay alta: la ventana se cerró antes de «Finalizar».
        if (!recibido) { limpiar(); resolve(null); return }
        code = recibido
        completar()
      },
      {
        config_id: WA_CONFIG_ID,
        response_type: 'code',
        override_default_response_type: true,
        extras: modo === 'coexistence'
          ? { setup: {}, featureType: 'whatsapp_business_app_onboarding', sessionInfoVersion: '3' }
          : { setup: {}, sessionInfoVersion: '2' },
      },
    )
  })
}

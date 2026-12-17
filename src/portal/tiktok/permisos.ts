import type { UsuarioOut } from '../../lib/api'
import { esDeNegocio, esGerencia } from '../../lib/roles'

/**
 * Espejo de la regla única del servidor para «ver como» (RF-27 CA6): quien mira como otro negocio solo
 * escribe mientras la concesión del dueño siga vigente. `ahora` se inyecta para poder probarlo.
 */
export function puedeEscribir(usuario: UsuarioOut | null, ahora: Date): boolean {
  if (!usuario) return false
  if (!usuario.impersonado_por) return true
  const hasta = usuario.impersonacion_escritura_hasta
  if (!hasta) return false
  const limite = new Date(hasta).getTime()
  return Number.isFinite(limite) && limite > ahora.getTime()
}

/** Owner o superadmin que puede escribir: vincular, desconectar, interruptor, borrar datos. */
export const puedeConfigurar = (usuario: UsuarioOut | null, ahora: Date): boolean =>
  esGerencia(usuario) && puedeEscribir(usuario, ahora)

/** Owner, superadmin o member que puede escribir: responder, ocultar. */
export const puedeOperar = (usuario: UsuarioOut | null, ahora: Date): boolean =>
  esDeNegocio(usuario) && puedeEscribir(usuario, ahora)

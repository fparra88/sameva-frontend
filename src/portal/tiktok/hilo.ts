/**
 * Tipos de la vista de TikTok y funciones puras del hilo (spec 002, RF-12 a RF-16).
 * Los tipos viven aquí y no en `lib/tipos.ts` porque solo los usa esta vista.
 */

export type RespondidoPor = 'equipo' | 'agente' | 'ninguno'
export type EstadoDecision = 'pendiente' | 'en_curso' | 'cobrada' | 'publicada' | 'omitido' | 'fallido'

export interface TikTokVideo {
  video_id: string
  titulo: string | null
  fecha: string | null
  /** Ya viene filtrado por el servidor, pero se vuelve a comprobar al pintarlo (`urlHttps`). */
  enlace_https: string | null
  portada_url: string | null
  /** Comentarios de nivel superior guardados por OperativAI (no es el total de TikTok). */
  total_recibidos: number
  sin_responder: number
}

/** El servidor manda en `aviso` el `detail` del error del proveedor: `{codigo, mensaje}` (o texto). */
export type AvisoServidor = string | { codigo?: string; mensaje?: string } | null

export interface TikTokPaginaVideos {
  videos: TikTokVideo[]
  cursor: string | null
  has_more: boolean
  desactualizado: boolean
  aviso: AvisoServidor
}

/** Respuesta anidada bajo un comentario. `origen`: `equipo`, `agente` o `tiktok` (publicada por terceros). */
export interface TikTokRespuesta {
  comment_id: string
  texto: string
  autor_nombre: string | null
  creado_tiktok: string | null
  like_count: number | null
  reply_count: number | null
  oculto: boolean
  origen: string
  respuestas: TikTokRespuesta[]
}

export interface TikTokDecision {
  estado: EstadoDecision
  motivo: string | null
}

export interface TikTokComentario {
  comment_id: string
  video_id: string
  texto: string
  autor_nombre: string | null
  creado_tiktok: string | null
  like_count: number | null
  reply_count: number | null
  oculto: boolean
  respondido_por: RespondidoPor
  respuestas: TikTokRespuesta[]
  tiene_mas_respuestas: boolean
  decision: TikTokDecision | null
}

export interface TikTokPaginaHilo {
  video_id: string
  comentarios: TikTokComentario[]
  cursor: string | null
  has_more: boolean
  desactualizado: boolean
  aviso: AvisoServidor
}

export interface TikTokHiloCompleto {
  comment_id: string
  video_id: string
  respuestas: TikTokRespuesta[]
  desactualizado: boolean
  aviso: AvisoServidor
}

export interface TikTokRespuestaPublicada {
  ok: boolean
  respuesta: { comment_id: string | null; texto: string; origen: string; creada_en: string }
  respondido_por: RespondidoPor
}

export interface TikTokModeracion { ok: boolean; oculto: boolean; sin_cambios: boolean }

export interface TikTokPrueba {
  texto: string
  publicaria: boolean
  motivo: string | null
  max_caracteres: number
}

/** RF-13 CA12: una página cuyo video ya no es el elegido se descarta entera (p. ej. llegó tarde). */
export function descartarPaginaAjena(videoElegido: string | null, pagina: TikTokPaginaHilo): TikTokPaginaHilo | null {
  return videoElegido !== null && pagina.video_id === videoElegido ? pagina : null
}

/** RF-13 CA9: fecha descendente y, en empate, id descendente (igual que el servidor). Sin fecha, al final. */
export function ordenarHilo(comentarios: readonly TikTokComentario[]): TikTokComentario[] {
  const tiempo = (c: TikTokComentario) => {
    const t = c.creado_tiktok ? new Date(c.creado_tiktok).getTime() : NaN
    return Number.isFinite(t) ? t : Number.NEGATIVE_INFINITY
  }
  return [...comentarios].sort((a, b) => {
    const dif = tiempo(b) - tiempo(a)
    if (dif !== 0 && !Number.isNaN(dif)) return dif
    return a.comment_id === b.comment_id ? 0 : a.comment_id < b.comment_id ? 1 : -1
  })
}

/** Suma la página nueva a lo que ya se ve: sin duplicados por `comment_id` (gana la versión nueva) y ordenado. */
export function fusionarPaginas(actual: readonly TikTokComentario[], nueva: readonly TikTokComentario[]): TikTokComentario[] {
  const porId = new Map<string, TikTokComentario>()
  for (const c of actual) porId.set(c.comment_id, c)
  for (const c of nueva) porId.set(c.comment_id, c)
  return ordenarHilo([...porId.values()])
}

/** RF-27 CA11: comentarios de nivel superior que ni el equipo ni el agente han respondido. */
export const contarSinResponder = (comentarios: readonly TikTokComentario[]): number =>
  comentarios.filter((c) => c.respondido_por === 'ninguno').length

function mapearRespuestas(
  respuestas: readonly TikTokRespuesta[], id: string, cambio: (r: TikTokRespuesta) => TikTokRespuesta,
): TikTokRespuesta[] {
  return respuestas.map((r) => {
    const base = r.comment_id === id ? cambio(r) : r
    return { ...base, respuestas: mapearRespuestas(base.respuestas, id, cambio) }
  })
}

/** Inserta la respuesta publicada bajo `padreId` (comentario o respuesta) y, si es un comentario, marca quién respondió. */
export function agregarRespuesta(
  comentarios: readonly TikTokComentario[], padreId: string, nueva: TikTokRespuesta, respondidoPor: RespondidoPor,
): TikTokComentario[] {
  const agregar = (r: TikTokRespuesta): TikTokRespuesta => ({ ...r, respuestas: [...r.respuestas, nueva] })
  return comentarios.map((c) => {
    if (c.comment_id === padreId) {
      return { ...c, respondido_por: respondidoPor, respuestas: [...c.respuestas, nueva] }
    }
    return { ...c, respuestas: mapearRespuestas(c.respuestas, padreId, agregar) }
  })
}

/** Refleja ocultar/mostrar en el comentario o la respuesta con ese id. */
export function marcarOculto(comentarios: readonly TikTokComentario[], id: string, oculto: boolean): TikTokComentario[] {
  const poner = (r: TikTokRespuesta): TikTokRespuesta => ({ ...r, oculto })
  return comentarios.map((c) => ({
    ...(c.comment_id === id ? { ...c, oculto } : c),
    respuestas: mapearRespuestas(c.respuestas, id, poner),
  }))
}

/** Reemplaza las respuestas de un comentario por la lista completa («Ver todas las respuestas»). */
export function reemplazarRespuestas(
  comentarios: readonly TikTokComentario[], id: string, respuestas: readonly TikTokRespuesta[],
): TikTokComentario[] {
  return comentarios.map((c) =>
    c.comment_id === id ? { ...c, respuestas: [...respuestas], reply_count: respuestas.length, tiene_mas_respuestas: false } : c)
}

/** RF-12 CA4 / RF-27: una dirección solo se vuelve enlace si es https. */
export function urlHttps(valor: string | null | undefined): string | null {
  if (typeof valor !== 'string') return null
  try {
    const u = new URL(valor)
    return u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}

/** RF-13 CA11: el comentario tiene más respuestas de las que se devolvieron. */
export const faltanRespuestas = (c: TikTokComentario): boolean =>
  c.tiene_mas_respuestas || (c.reply_count ?? 0) > c.respuestas.length

/** Texto del aviso del servidor (RF-17), venga como cadena o como `{codigo, mensaje}`. */
export function textoAviso(aviso: AvisoServidor | undefined): string | null {
  if (typeof aviso === 'string') return aviso.trim() || null
  if (aviso && typeof aviso.mensaje === 'string') return aviso.mensaje.trim() || null
  return null
}

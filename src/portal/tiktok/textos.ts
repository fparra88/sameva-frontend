/** Textos del canal TikTok en español (RF-27 CA13). Un solo lugar para que el copy y los tests coincidan. */

/** Aviso aprobado (D11, RF-25). Literal: no se reescribe ni se acorta; un test lo compara letra por letra. */
export const AVISO_DMS_TIKTOK =
  'Los mensajes directos de TikTok están en proceso de implementación. Te avisaremos cuando comiencen a funcionar.'

export const TITULO_TARJETA = 'TikTok'
export const DESCRIPCION_TARJETA = 'Comentarios de tus videos de TikTok: léelos, respóndelos y deja que el agente conteste.'

export const TEXTO_SIN_PLAN = 'Función no incluida en tu plan.'
export const TEXTO_MEJORAR_PLAN = 'Mejora tu plan para responder los comentarios de TikTok.'
export const RUTA_SUSCRIPCION = '/portal/cuenta?vista=suscripcion'
export const RUTA_VISTA_TIKTOK = '/portal/tiktok'

export const TEXTO_NO_DISPONIBLE = 'TikTok no está disponible por ahora.'
export const TEXTO_SIN_VINCULAR = 'Todavía no has vinculado ninguna cuenta de TikTok.'
export const TEXTO_PENDIENTE = 'Estamos esperando la autorización de TikTok. Si ya la diste, pulsa Actualizar en unos segundos.'

/** RF-22 CA5. El nombre de la cuenta se añade al render si lo hay. */
export const TEXTO_INTERRUPTOR_COSTO = 'Cada respuesta cuesta 1 crédito y se publica con el nombre de la cuenta'

export const AVISO_REVOCAR_EN_TIKTOK =
  'Para retirar el acceso por completo, revócalo también en la configuración de TikTok (Seguridad y permisos): OperativAI no puede revocarlo por ti.'

/** RF-24 CA13: motivo y acción posible por cada motivo de «requiere atención». */
export const MOTIVOS_ATENCION: Record<string, { motivo: string; accion: 'revincular' | 'reintentar_registro' | 'esperar' }> = {
  autorizacion_revocada: {
    motivo: 'TikTok dejó de aceptar la conexión de tu cuenta. El agente no responde hasta que la vuelvas a vincular.',
    accion: 'revincular',
  },
  fallas_sostenidas: {
    motivo: 'TikTok no responde de forma sostenida para tu cuenta. Revisa de nuevo en unos minutos.',
    accion: 'esperar',
  },
  webhook_no_registrado: {
    motivo: 'No se pudo registrar el aviso de comentarios nuevos de tu cuenta. Los comentarios nuevos no llegarán en vivo.',
    accion: 'reintentar_registro',
  },
}
export const MOTIVO_ATENCION_GENERICO = {
  motivo: 'Tu cuenta de TikTok necesita atención.',
  accion: 'revincular' as const,
}

/** RF-28 CA6: un mensaje en español por cada código de vinculación. */
export const MENSAJE_VINCULACION: Record<string, string> = {
  cuenta_tiktok_no_encontrada: 'No se pudo vincular esa cuenta de TikTok. Revisa que sea la correcta e inténtalo de nuevo.',
  cuenta_tiktok_ya_vinculada: 'Esa cuenta de TikTok ya estaba vinculada a tu negocio.',
  tiktok_cuenta_no_confirmada: 'No pudimos confirmar tu cuenta de TikTok. Inténtalo de nuevo.',
  demasiados_intentos: 'Hiciste demasiados intentos de vincular cuentas. Espera un poco antes de volver a intentarlo.',
  tiktok_no_configurado: 'TikTok no está disponible por ahora.',
  tiktok_autorizacion_cancelada: 'Cancelaste la autorización en TikTok. Puedes volver a intentarlo.',
  tiktok_sesion_expirada: 'La autorización caducó. Vuelve a vincular tu cuenta de TikTok.',
}
export const MENSAJE_VINCULACION_GENERICO = 'No se pudo vincular esa cuenta de TikTok. Inténtalo de nuevo.'

export const RETORNO = {
  terminando: 'Estamos terminando de vincular tu cuenta de TikTok. Esto puede tardar unos segundos.',
  vinculada: 'Cuenta de TikTok vinculada. El agente nace apagado: enciéndelo cuando quieras que responda.',
  yaVinculada: 'Esa cuenta de TikTok ya estaba vinculada a tu negocio.',
  noSePudo: 'No se pudo vincular esa cuenta de TikTok.',
  cancelada: 'La autorización de TikTok se canceló o expiró. Puedes volver a intentarlo.',
  sinSesion: 'No encontramos una vinculación en curso. Puedes volver a intentarlo.',
  agotada: 'No recibimos la confirmación de TikTok. Pulsa Reintentar para volver a empezar.',
} as const

export const BORRADO = {
  boton: 'Borrar datos de TikTok',
  titulo: '¿Borrar los datos de TikTok?',
  explicacion:
    'Se borrarán de forma definitiva los comentarios, respuestas, decisiones del agente, videos guardados y sesiones de vinculación de TikTok de tu negocio. Los créditos ya cobrados y el consumo no se tocan. No se puede deshacer.',
  confirmar: 'Sí, borrar los datos',
  hecho: 'Datos de TikTok borrados.',
  sinDatos: 'No había datos de TikTok que borrar.',
  cuentaActiva: 'Desconecta tu cuenta de TikTok antes de borrar sus datos.',
} as const

export const DESCONEXION = {
  titulo: '¿Desconectar tu cuenta de TikTok?',
  explicacion:
    'Dejaremos de recibir comentarios de esa cuenta y el agente dejará de responder. No se borra nada: puedes volver a vincularla o borrar los datos después.',
} as const

// ---------------------------------------------------------------- Vista /portal/tiktok (T9)

export const RUTA_CANALES = '/portal/canales'

export const VISTA = {
  titulo: 'TikTok',
  subtitulo: 'Los comentarios de tus videos: léelos, respóndelos y modéralos desde aquí.',
  sinVincular: 'TikTok sin vincular',
  sinVincularAyuda: 'Vincula tu cuenta de TikTok en Canales para ver y responder los comentarios de tus videos.',
  irACanales: 'Ir a Canales',
  atencionAccion: 'Revisar en Canales',
  videos: 'Videos',
  cargandoVideos: 'Cargando videos…',
  sinVideos: 'Todavía no hay videos para mostrar. Cuando tu cuenta tenga videos aparecerán aquí.',
  verMasVideos: 'Ver más videos',
  sinTitulo: 'Video sin título',
  abrirEnTikTok: 'Abrir en TikTok',
  volverAVideos: 'Volver a los videos',
  elegirVideo: 'Elige un video para ver sus comentarios.',
  conteoNota: 'Los números cuentan solo los comentarios que OperativAI ha recibido, no el total que muestra TikTok.',
  reintentar: 'Reintentar',
} as const

export const HILO = {
  region: 'Comentarios del video',
  cargando: 'Cargando comentarios…',
  vacio: 'Este video todavía no tiene comentarios en OperativAI.',
  todos: 'Todos',
  sinResponder: 'Sin responder',
  filtroVacio: 'No hay comentarios sin responder en lo que ya cargaste.',
  verMas: 'Ver más comentarios',
  cargandoMas: 'Cargando…',
  verTodasRespuestas: 'Ver todas las respuestas',
  cargandoRespuestas: 'Cargando respuestas…',
  /** RF-17 CA6: datos guardados porque TikTok no respondió. */
  desactualizado: 'Mostramos los datos guardados en OperativAI; pueden no estar al día.',
  usuarioAnonimo: 'Usuario de TikTok',
  oculto: 'oculto',
  visible: 'visible',
  responder: 'Responder',
  ocultar: 'Ocultar',
  mostrar: 'Mostrar',
  etiquetaRespuesta: 'Tu respuesta',
  enviar: 'Enviar respuesta',
  enviando: 'Enviando…',
  cancelar: 'Cancelar',
  agentePreparando: 'El agente está preparando una respuesta.',
} as const

export const RESPONDIDO_POR: Record<string, string> = {
  equipo: 'Respondido por el equipo',
  agente: 'Respondido por el agente de IA',
  ninguno: 'Sin responder',
}
export const ORIGEN_RESPUESTA: Record<string, string> = {
  equipo: 'Respuesta del equipo',
  agente: 'Respuesta del agente de IA',
}

/** RF-27 CA9: motivo (en español) por el que el agente no publicó. La frase se antepone según el estado. */
export const MOTIVOS_DECISION: Record<string, string> = {
  modulo_desactivado: 'TikTok no está incluido en tu plan',
  cuenta_inactiva: 'la cuenta de TikTok no estaba activa',
  cuenta_requiere_atencion: 'la cuenta de TikTok necesitaba atención',
  agente_apagado: 'el agente estaba apagado',
  rafaga_webhook: 'llegaron demasiados comentarios de golpe y se dejó este para el equipo',
  agente_no_disponible: 'el agente no estaba disponible en ese momento',
  sin_acceso: 'el agente de IA o tu suscripción no tenían acceso',
  no_es_nivel_superior: 'era una respuesta a otro comentario y el agente solo contesta comentarios',
  comentario_propio: 'el comentario era de tu propia cuenta',
  comentario_oculto: 'el comentario estaba oculto',
  sin_texto: 'el comentario no tenía texto',
  demasiado_antiguo: 'el comentario era demasiado antiguo',
  tope_mensual: 'llegaste al límite mensual de llamadas de IA de tu plan',
  tope_video_hora: 'se alcanzó el máximo de respuestas por hora en este video',
  tope_negocio_hora: 'se alcanzó el máximo de respuestas por hora de tu negocio',
  sin_creditos: 'no tenías créditos suficientes',
  texto_no_valido: 'la respuesta generada no cumplía las reglas (por ejemplo, era muy larga o traía enlaces)',
  error_modelo: 'la IA no pudo generar la respuesta',
  reintentos_agotados: 'se agotaron los reintentos',
  texto_perdido: 'se perdió la respuesta generada',
  publicacion_fallida: 'no se pudo publicar la respuesta en TikTok',
  cuenta_no_disponible: 'la cuenta de TikTok ya no estaba disponible',
}
export const DECISION_EN_PROCESO = new Set(['pendiente', 'en_curso', 'cobrada'])

export function textoDecision(estado: string, motivo: string | null): string | null {
  if (estado !== 'omitido' && estado !== 'fallido') return null
  const frase = motivo ? MOTIVOS_DECISION[motivo] : undefined
  if (estado === 'omitido') return frase ? `El agente no respondió: ${frase}.` : 'El agente no respondió este comentario.'
  return frase ? `El agente no pudo responder: ${frase}.` : 'El agente no pudo responder este comentario.'
}

/** Mensajes por código de error del servidor (RF-17); si no hay código conocido se usa el texto de la API. */
export const ERRORES_TIKTOK: Record<string, string> = {
  tiktok_recurso_no_disponible:
    'TikTok no permite esa acción sobre este video o comentario (puede ser privado o haber sido borrado).',
  tiktok_requiere_atencion: 'La conexión con TikTok necesita atención. Revísala en Canales.',
  tiktok_no_responde: 'TikTok no responde por ahora.',
  tiktok_limite: 'TikTok pidió esperar unos segundos.',
  tiktok_no_encontrado: 'No encontramos ese video o comentario.',
  tiktok_sin_cuenta: 'Primero vincula tu cuenta de TikTok.',
}
export const ERROR_GENERICO = 'No se pudo completar la acción. Inténtalo de nuevo.'

export const PRUEBA = {
  boton: 'Probar agente',
  titulo: 'Probar agente',
  explicacion:
    'Escribe un comentario de ejemplo y verás la respuesta que el agente publicaría. No se publica nada, no se cobran créditos ni cuenta para tus límites.',
  etiquetaComentario: 'Comentario de ejemplo',
  etiquetaTitulo: 'Título del video (opcional)',
  probar: 'Probar',
  probando: 'Probando…',
  cerrar: 'Cerrar',
  maximo: 500,
  excede: 'El comentario de ejemplo admite como máximo 500 caracteres.',
  resultado: 'Respuesta del agente',
  seriaPublicada: 'Se publicaría tal cual.',
  noPublicaria: 'no se publicaría',
  sinTexto: 'El agente no generó ninguna respuesta.',
} as const

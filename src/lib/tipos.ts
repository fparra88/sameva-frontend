/** Espejo mínimo de los schemas de la API (operativ_server/schemas.py) que usa la Bandeja. */

export interface ConversacionItem {
  id: string
  user_id: string | null
  channel_type: string
  status: string
  started_at: string
  last_message_at: string
  usuario_nombre: string | null
  usuario_handle: string | null
  usuario_username: string | null
  total_mensajes: number
  ultimo_mensaje: string | null
  minutos_restantes_ventana: number | null
  asignado_a: string | null
  asignado_nombre: string | null
  numero_telefono_visible: string | null
  tiene_varios_numeros: boolean
  /** El agente la delegó y nadie del equipo ha escrito desde entonces. */
  necesita_humano: boolean
}

export interface Adjunto { id: string; mime: string; nombre: string; bytes: number }

export interface Mensaje {
  id: string
  role: 'user' | 'assistant' | 'human' | string
  content: string
  created_at: string
  enviado_por: string | null
  adjuntos: Adjunto[]
  /** Nota de voz del cliente transcrita por el agente (el audio no se guarda). */
  transcripcion?: string | null
}

export interface ConversacionDetalle {
  id: string
  user_id: string | null
  channel_type: string
  status: string
  started_at: string
  usuario_nombre: string | null
  usuario_handle: string | null
  usuario_username: string | null
  minutos_restantes_ventana: number | null
  minutos_restantes_ventana_humana: number | null
  asignado_a: string | null
  asignado_nombre: string | null
  asignacion_nota: string | null
  numero_telefono_visible: string | null
  /** El agente la delegó y nadie del equipo ha escrito desde entonces. */
  necesita_humano: boolean
  mensajes: Mensaje[]
}

export interface Lead {
  id: string
  user_id: string
  cliente_nombre: string | null
  cliente_handle: string | null
  vendedor_id: string | null
  vendedor_nombre: string | null
  estado: string
  monto_estimado: string | number | null
  motivo_perdida: string | null
  actualizado_en: string
  transiciones_posibles: string[]
  proximo_seguimiento: string | null
  seguimiento_nota: string | null
}

export interface HistorialLead {
  estado_anterior: string | null
  estado_nuevo: string
  vendedor_nombre: string | null
  nota: string | null
  creado_en: string
}

// ---------- Embudo (tablero del dueño) ----------

/** Lead con lo llenado en el CRM más lo que se sabe por su chat (GET /tenants/{id}/embudo). */
export interface LeadEmbudo extends Lead {
  cliente_username: string | null
  cliente_desde: string | null
  alta_en: string | null
  etapa_desde: string | null
  conversation_id: string | null
  canal: string | null
  chat_estado: string | null
  chat_asignado_a: string | null
  chat_asignado_nombre: string | null
  ultimo_mensaje_en: string | null
  ultimo_mensaje: string | null
  /** 'user' = el cliente escribió al último. */
  ultimo_mensaje_rol: string | null
  total_mensajes: number
  mensajes_cliente: number
}

export interface EtapaResumen { estado: string; total: number; monto: string | number; sin_vendedor: number; seguimientos_vencidos: number }

export interface EmbudoDatos {
  leads: LeadEmbudo[]
  etapas: EtapaResumen[]
  por_canal: { canal: string; total: number; ganados: number; monto_ganado: string | number }[]
  motivos_perdida: { motivo: string; total: number }[]
}

export interface MetricasEmbudo {
  total_clientes: number
  etapas: { estado: string; total: number; porcentaje: number; horas_promedio: number | null }[]
  tasa_conversion_global: number | null
  ranking: { vendedor_id: string; nombre: string; activo: boolean; abiertos: number; ganados: number; perdidos: number; monto_ganado: string | number; tasa_cierre: number | null }[]
}

export interface ConversionEmbudo { total_leads: number; etapas: { estado: string; alcanzados: number; porcentaje: number }[] }

export interface TendenciaEmbudo { meses: { periodo: string; nuevos: number; ganados: number; perdidos: number; monto_ganado: string | number }[] }

export interface Vendedor { id: string; nombre: string; activo: boolean; clientes_activos: number; portal_user_id: string | null }

export interface Servicios { gestion_vendedores_activo: boolean }

export interface Asignable { id: string; nombre: string; email: string; role: string }

export interface EstadoConversacion { id: string; status: string; asignado_a: string | null }

// ---------- Agente ----------

export interface LimitesAgente {
  plan: string | null
  modelos_permitidos: string[]
  modelo_por_defecto: string | null
  historial_maximo: number
}

/** GET /agente (Instagram, Facebook y chat web comparten esta configuración). */
export interface AgenteConfig {
  agent_name: string
  system_prompt: string
  model: string | null
  temperature: number
  history_window: number
  is_active: boolean
  limites_plan: LimitesAgente | null
}

/** GET /agente/numeros/{id}. */
export interface NumeroConfig {
  id: string
  phone_number_id: string
  estado: string
  es_principal: boolean
  es_linea_avisos: boolean
  agent_name: string
  system_prompt: string
  model: string | null
  temperature: number
  history_window: number
  agente_activo: boolean
  configuracion_incompleta: boolean
  limites_plan: LimitesAgente | null
}

export type ModoConexion = 'standard' | 'coexistence'

export interface NumeroWhatsApp {
  id: string
  phone_number_id: string
  telefono_visible: string | null
  connection_mode: ModoConexion
  estado: string
  es_principal: boolean
  es_linea_avisos: boolean
  vinculado_en: string | null
  agent_name: string
  agente_activo: boolean
  configuracion_incompleta: boolean
}

export interface ListaNumeros {
  numeros: NumeroWhatsApp[]
  tope: number | null
  plazas_usadas: number
  plazas_libres: number | null
  coexistencia_permitida: boolean
  puede_elegir_avisos: boolean
}

export interface PausarNumeroOut { numero: NumeroWhatsApp; sin_numero_activo: boolean }

export interface CanalSocial {
  channel_type: string
  page_id: string | null
  ig_user_id: string | null
  is_active: boolean
  updated_at: string | null
}

export interface IniciarConnectOut { connect_url: string }

/** Plan del catálogo tal como lo ve gerencia (activos e inactivos). */
export interface PlanGerencia {
  nombre: string
  descripcion: string | null
  precio_monthly: string
  precio_annual: string | null
  max_vendedores: number | null
  max_proveedores: number | null
  max_leads_mensuales: number | null
  creditos_incluidos_mensual: string
  agente_ia_activo: boolean
  gestion_vendedores_activo: boolean
  herramientas_activo: boolean
  crm_campo_activo: boolean
  calendario_activo: boolean
  activo: boolean
  orden: number
  stripe_price_id: string | null
  modelos_permitidos: string[] | null
  historial_maximo: number | null
  max_numeros_whatsapp: number | null
  coexistencia_activa: boolean
  destacado: boolean
  herramientas_plan: string[]
}
export interface UsuarioGerencia {
  id: string; email: string; full_name: string; cargo: string; creado_en: string
  tiene_cuenta_portal: boolean; ultimo_acceso: string | null; es_yo: boolean
  es_principal: boolean; puede_administrar: boolean
}
export type EstadoTenant = 'activo' | 'prueba' | 'suspendido' | 'baja'
export interface ConsumoTenant { tokens_entrada: number; tokens_salida: number; tokens_total: number; costo_usd: string; llamadas: number }
export interface TenantGerencia {
  tenant_id: string; nombre: string; email: string | null; alta: string | null
  estado: EstadoTenant; estado_motivo: string | null; estado_actualizado_en: string | null; estado_actualizado_por: string | null
  agente_ia_activo: boolean; gestion_vendedores_activo: boolean; calendario_activo: boolean; agente_operando: boolean
  plan: string | null; estado_suscripcion: string | null; origen_suscripcion: string | null
  fecha_renovacion: string | null; precio_monthly: string | null
  creditos_disponibles: string; creditos_gastados: string
  usuarios_portal: number; vendedores_activos: number; canales_activos: number; ultimo_mensaje: string | null
  consumo: ConsumoTenant
  ingreso_periodo: string; costo_moneda: string | null; margen: string | null; tipo_cambio_fuente: string
}
export interface ListaTenantsGerencia { total: number; dias: number; moneda: string; tipo_cambio_configurado: boolean; tipo_cambio_fuente: string; items: TenantGerencia[] }
export interface ResumenGerencia {
  dias: number; tenants_total: number; tenants_activos: number; tenants_prueba: number; tenants_suspendidos: number; tenants_baja: number
  tenants_nuevos: number; tenants_con_actividad: number; tenants_en_riesgo: number
  suscripciones_activas: number; mrr: string; mensajes: number; consumo: ConsumoTenant; ingresos_periodo: string
  moneda: string; ingreso_estimado: string; costo_moneda: string | null; margen: string | null
}
export interface EliminacionTenant {
  eliminable: boolean; bloqueos: { codigo: string; mensaje: string }[]
  creditos_disponibles: string; usuarios_portal: number; conversaciones: number; transacciones: number
}
export interface EntradaAuditoria {
  id: string; actor_email: string; accion: string; tenant_id: string | null; tenant_nombre: string | null
  detalle: Record<string, unknown>; creado_en: string
}
export interface ProblemaSalud { tipo: string; severidad: 'alta' | 'media' | 'baja'; tenant_id: string | null; tenant_nombre: string | null; detalle: string; fecha: string | null; datos: Record<string, unknown> }
export interface AlertaGerencia { id: string; tipo: string; tenant_id: string | null; tenant_nombre: string | null; titulo: string; detalle: Record<string, unknown>; creada_en: string; revisada_en: string | null; revisada_por: string | null }
export interface SaludGerencia { generado_en: string; problemas: ProblemaSalud[]; alertas_abiertas: AlertaGerencia[] }
export interface ConsumoGerencia {
  desde: string; hasta: string; total: ConsumoTenant
  por_dia: { dia: string; tokens_total: number; costo_usd: string; llamadas: number }[]
  por_modelo: { modelo: string; tokens_total: number; costo_usd: string; llamadas: number }[]
}
export interface CohorteGerencia { mes: string; tamano: number; activos: number[]; retencion: number[] }
export type EstadoAccesoSoporte = 'pendiente' | 'aprobada' | 'rechazada' | 'revocada' | 'cancelada' | 'vencida' | 'terminada'
export interface SolicitudSoporte {
  id: string; gerente_email: string; motivo: string; estado: EstadoAccesoSoporte
  creada_en: string; expira_en: string; resuelta_en: string | null
  canal: 'portal' | 'correo' | null; duracion_min: number | null; concede_hasta: string | null
}
export interface InfoEnlaceSoporte { tenant_nombre: string; gerente_email: string; motivo: string; estado: EstadoAccesoSoporte; expira_en: string }
/** Categoría de correo que la cuenta puede apagar (`GET /preferencias/correo`; solo las de su rol). */
export interface CategoriaCorreo { id: string; etiqueta: string; descripcion: string; activo: boolean }
export interface PreferenciasCorreo { categorias: CategoriaCorreo[] }
export type EstadoReporte ='abierto' | 'en_revision' | 'resuelto'
/** Reporte de «Reportar un problema» tal como lo ve gerencia. */
export interface ReporteIncidencia {
  id: string; tenant_id: string | null; nombre_negocio: string | null; email: string
  resumen: string; descripcion: string; contexto: Record<string, unknown>
  estado: EstadoReporte; creado_en: string; atendido_por: string | null; atendido_en: string | null; tiene_adjunto: boolean
}
export interface CatalogoModelos { modelos: string[]; nombres: Record<string, string>; historial_min: number; historial_max: number }

export interface PaginaMeta { page_id: string; nombre: string; ig_user_id: string | null; ig_username: string | null; ya_conectada: boolean }
export interface ResultadoPagina { page_id: string; nombre?: string; ok: boolean; detalle?: string; canales?: string[] }

export interface EstadoConnectInstagram {
  session_id: string
  estado: 'pendiente' | 'completado' | 'fallido' | string
  resultado: string | null
  codigo: string | null
  username: string | null
}

export interface TurnoPrueba { role: 'user' | 'assistant'; content: string }

export interface ProbarAgenteOut {
  texto: string
  modelo: string
  transferida: boolean
  herramientas: { tool_key: string; parametros: Record<string, unknown> }[]
  tokens_entrada: number
  tokens_salida: number
  restantes_hoy: number
}

// ---------- Herramientas ----------

export interface Herramienta {
  tool_key: string
  tool_type: string
  display_name: string
  description: string
  is_enabled: boolean
  last_verified_at: string | null
  nombre_documento: string | null
  url_original: string | null
  /** La crea y mantiene el sistema (calendario): se pausa o edita, no se borra. */
  gestionada: boolean
  /** Solo `db_externa` (nada secreto: la contraseña nunca llega al navegador). */
  motor?: string | null
  host?: string | null
  base?: string | null
  estado?: 'ok' | 'requiere_atencion' | null
  n_objetos?: number | null
}

export type MotorDb = 'postgresql' | 'mysql'

export interface DbExternaInfo {
  disponible: boolean
  incluida_en_plan: boolean
  ip_salida: string | null
  conexiones_usadas: number
  conexiones_max: number
  motores: MotorDb[]
  texto_version: string
}

export interface ArchivoEnvio {
  id: string; nombre: string; descripcion: string; mime: string; tipo_wa: 'image' | 'document'; bytes: number; created_at: string
}
export interface ArchivosEnvioInfo { disponible: boolean; incluida_en_plan: boolean; maximo: number; archivos: ArchivoEnvio[] }

export interface DbColumna { nombre: string; tipo: string; sensible: boolean }
export interface DbObjeto { objeto: string; esquema: string | null; nombre: string; tipo: 'vista' | 'tabla'; columnas: DbColumna[] }
export interface DbPermisos { hay: boolean; verificable: boolean; detalle: string[] }
export interface DbProbarResultado { objetos: DbObjeto[]; permisos_escritura: DbPermisos }

/** Lo no secreto de una conexión guardada, para reabrir el asistente. */
export interface DbExternaDetalle {
  display_name: string
  description: string
  motor: MotorDb
  host: string
  puerto: number | null
  base: string
  usuario: string
  ssl_modo: 'require' | 'verify'
  estado: 'ok' | 'requiere_atencion'
  ultimo_error: string | null
  objetos: { objeto: string; descripcion: string; columnas: string[] }[]
}

export interface HerramientaNumero {
  tool_key: string
  tool_type: string | null
  display_name: string | null
  activa: boolean
  permitida_por_plan: boolean
}

// ---------- Agenda (calendario de citas) ----------

export type EstadoReserva = 'confirmada' | 'cancelada' | 'completada' | 'no_asistio'
export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia'

export interface ServiciosTenant { tenant_id: string; agente_ia_activo: boolean; calendario_activo: boolean; gestion_vendedores_activo: boolean; zona_horaria: string }

export interface Proveedor { id: string; nombre: string; color: string; activo: boolean; orden: number; portal_user_id: string | null }
export interface CupoProveedores { plan: string | null; maximo: number | null; activos: number }

export interface ServicioCita {
  id: string
  nombre: string
  duracion_minutos: number
  precio: string | number | null
  activo: boolean
  antelacion_cancelacion_horas: number | null
}

export interface Reserva {
  id: string
  proveedor_id: string
  proveedor_nombre: string
  proveedor_color: string
  servicio_id: string
  servicio_nombre: string
  hora_inicio: string
  hora_fin: string
  estado: EstadoReserva
  user_id: string | null
  cliente_nombre: string | null
  cliente_telefono: string | null
  notas: string | null
  precio_cobrado: string | number | null
  metodo_pago: MetodoPago | null
  creado_en: string
  cancelacion_tardia: boolean
  cancelada_por: 'cliente' | 'equipo' | null
  antelacion_aplicada_horas: number | null
}

export interface HorarioSemanal { id: string; proveedor_id: string; dia_semana: number; hora_inicio: string; hora_fin: string }
export interface Descanso { id: string; proveedor_id: string; dia_semana: number | null; fecha: string | null; hora_inicio: string; hora_fin: string; etiqueta: string | null }
export interface Excepcion { id: string; proveedor_id: string; fecha: string; disponible: boolean; hora_inicio: string | null; hora_fin: string | null }
export interface ReemplazarHorariosOut { horarios: HorarioSemanal[]; reservas_en_conflicto: Reserva[] }

export interface CorteDiario { fecha: string; total_servicios: number; total_cobrado: string | number; servicios: Reserva[] }

export interface AvisoCita {
  id: string
  reserva_id: string
  tipo: 'cancelacion' | 'recordatorio'
  hora_inicio: string
  estado: 'en_curso' | 'enviado' | 'omitido' | 'fallido'
  motivo: string | null
  sin_conversacion: boolean
  creado_en: string
  cerrado_en: string | null
}

export interface ReservaAuditoria {
  id: string
  reserva_id: string
  evento: 'creada' | 'reprogramada' | 'cambio_barbero' | 'cancelada' | 'completada' | 'no_asistio'
  estado_anterior: EstadoReserva | null
  estado_nuevo: EstadoReserva
  motivo: string | null
  origen: 'portal' | 'n8n' | 'sistema'
  actor: string
  creado_en?: string
  proveedor_nombre: string
  servicio_nombre: string
  cliente_nombre: string | null
}

// ---------- Ajustes (perfil, usuarios del negocio, cuenta) ----------

export type GeneroPerfil = 'femenino' | 'masculino' | 'prefiero_no_decirlo'
export type CampoPerfil = 'nombres' | 'apellido_paterno' | 'fecha_nacimiento' | 'genero'

export interface Perfil {
  nombres: string | null
  apellido_paterno: string | null
  apellido_materno: string | null
  fecha_nacimiento: string | null
  genero: GeneroPerfil | null
  empresa: string | null
  completo: boolean
  faltantes: CampoPerfil[]
  tiene_foto: boolean
  foto_version: string | null
  recordatorio_dias_restantes: number | null
}

export type RolInvitable = 'member' | 'vendedor' | 'proveedor'

export interface UsuarioEquipo {
  id: string
  email: string
  role: string
  activo: boolean
  nombre: string | null
  vendedor_nombre: string | null
  proveedor_nombre: string | null
  ultimo_acceso: string | null
  es_tu_cuenta: boolean
}

export interface Invitacion {
  id: string
  email: string
  role: RolInvitable
  vendedor_nombre: string | null
  proveedor_nombre: string | null
  creada_en: string
  expira_en: string
  vencida: boolean
}

export interface InvitacionCreada extends Invitacion { enlace: string; correo_enviado: boolean }

export interface EliminacionCuenta {
  eliminable: boolean
  bloqueos: { codigo: string; mensaje: string }[]
  pagado_hasta: string | null
  creditos_disponibles: string | number
  usuarios_portal: number
  conversaciones: number
  verificacion: 'password' | 'google'
}

// ---------- Suscripción y cobros ----------

export type EstadoPago = 'pendiente' | 'aprobado' | 'rechazado' | 'cancelado' | 'reembolsado'

export interface Plan {
  nombre: string
  descripcion: string | null
  precio_monthly: string | number
  max_vendedores: number | null
  max_proveedores: number | null
  max_leads_mensuales: number | null
  creditos_incluidos_mensual: string | number
  agente_ia_activo: boolean
  gestion_vendedores_activo: boolean
  herramientas_activo: boolean
  crm_campo_activo: boolean
  calendario_activo: boolean
  /** false = gerencia lo apagó pero este negocio aún lo tiene contratado. */
  disponible?: boolean
}

/** Plan tal como lo ve la landing (`GET /planes/publicos`, sin sesión). */
export interface PlanPublico extends Omit<Plan, 'disponible'> {
  destacado: boolean
}

export interface CatalogoPagos { planes: Plan[]; paquetes: { creditos: string | number; precio: string | number }[] }

export interface SuscripcionEstado {
  plan: string | null
  estado_suscripcion: string | null
  fecha_renovacion: string | null
  /** 'prueba' = prueba gratuita sin tarjeta; 'pago' = plan contratado. */
  origen: 'pago' | 'prueba' | null
  precio_monthly: string | number | null
  creditos_disponibles: string | number
  creditos_gastados: string | number
  suscripcion_recurrente: boolean
  cancela_al_vencer: boolean
  portal_disponible: boolean
  uso_ia: UsoIa
}

/** Llamadas de IA del ciclo; `limite: null` = el plan no tiene tope. */
export interface UsoIa {
  usadas: number
  limite: number | null
  porcentaje: number | null
  agotado: boolean
  ciclo_inicio: string | null
  ciclo_fin: string | null
  plan_siguiente: string | null
}

export interface Transaccion {
  id: string
  tipo: string
  concepto: string | null
  monto: string | number
  estado_pago: EstadoPago
  metodo_pago: string | null
  ultimos_4_digitos: string | null
  creado_en: string
}

export interface CheckoutEstado { id: string; tipo: string; monto: string | number; estado: EstadoPago; fecha: string }

export interface ConnectEstado {
  conectado: boolean
  charges_habilitado: boolean
  payouts_habilitado: boolean
  detalles_enviados: boolean
  requisitos_pendientes: string[]
}

export interface CobroConnect {
  id: string
  descripcion: string
  monto: string | number
  moneda: string
  url_cobro: string | null
  estado: 'activo' | 'pagado' | 'desactivado'
  generado_por_agente: boolean
  creado_en: string
  pagado_en: string | null
}

// ---------- Onboarding (cuestionario de bienvenida + prueba gratuita) ----------

export type GiroNegocio = 'salon_belleza' | 'salud' | 'restaurante' | 'tienda' | 'inmobiliaria' | 'servicios_profesionales' | 'educacion' | 'otro'
export type TonoAgente = 'cercano' | 'formal' | 'juvenil'
export type CanalOnboarding = 'whatsapp' | 'instagram' | 'facebook'

export interface OnboardingRespuestas {
  giro: GiroNegocio
  descripcion: string
  agenda_citas: boolean
  vende_por_chat: boolean
  visitas_campo: boolean
  consulta_sistemas: boolean
  num_vendedores: number
  num_proveedores: number
  canales: CanalOnboarding[]
  tono: TonoAgente
  horario: string
}

export interface OnboardingOut {
  estado: 'sin_iniciar' | 'pendiente' | 'omitido' | 'completado'
  respuestas: OnboardingRespuestas | null
  recomendacion: {
    system_prompt: string
    modulos: string[]
    plan: { nombre: string; precio_monthly: string | number; herramientas: string[]; cubre_todo: boolean; faltantes: string[] } | null
  } | null
  prueba_disponible: boolean
  dias_prueba: number
  prompt_editado: boolean
}

export interface OnboardingAplicadoOut {
  prompt_actualizado: boolean
  modulos_encendidos: string[]
  modulos_pendientes: string[]
  prueba: { plan: string; vence: string } | null
  plan_recomendado: string | null
}

// ---- Plantillas de WhatsApp del negocio (/plantillas-whatsapp, routers/plantillas_whatsapp_tenant.py) ----
export type CategoriaPlantilla = 'UTILITY' | 'MARKETING' | 'AUTHENTICATION'
export type EstadoPlantillaMeta = 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAUSED' | 'DISABLED'

/** Componente tal como lo guarda Meta (HEADER/BODY/FOOTER/BUTTONS). Forma tolerante: viene de Meta. */
export interface ComponentePlantilla {
  type: string
  format?: string
  text?: string
  buttons?: { type: string; text?: string; url?: string; phone_number?: string }[]
  [clave: string]: unknown
}

export interface PlantillaUsoAviso { tipo: 'recordatorio' | 'cancelacion'; activo: boolean }

export interface PlantillaTenant {
  nombre: string
  idioma: string
  categoria: CategoriaPlantilla
  estado: EstadoPlantillaMeta
  motivo_rechazo: string | null
  componentes: ComponentePlantilla[]
  variables_cuerpo: number
  variable_encabezado: boolean
  actualizada_en: string
  sincronizada_en: string | null
  en_uso_por: PlantillaUsoAviso[]
  /** Cuenta de WhatsApp Business (WABA) de la plantilla: la WABA en Meta directo, 'unica' en NeuroAPI. */
  cuenta: string
}

/** Una WABA del negocio: sus números comparten plantillas (GET /plantillas-whatsapp/mis-cuentas). */
export interface CuentaPlantillas {
  clave: string
  numeros: { id: string | null; telefono_visible: string | null; es_principal: boolean }[]
  /** La del número principal: la que usan los avisos de cita. */
  de_avisos: boolean
}

export interface CuentasPlantillas {
  proveedor: 'meta' | 'neuroapi' | null
  cuentas: CuentaPlantillas[]
  /** `varias_cuentas_neuroapi`: se puede mirar, pero crear/borrar/probar da 409. */
  bloqueo: string | null
  mensaje_bloqueo: string | null
}

export interface BotonPlantillaIn { tipo: 'QUICK_REPLY' | 'URL' | 'PHONE_NUMBER'; texto: string; url?: string; telefono?: string }

export interface PlantillaCrearIn {
  nombre: string
  idioma: string
  categoria: CategoriaPlantilla
  encabezado?: string | null
  ejemplo_encabezado?: string | null
  cuerpo: string
  ejemplos_cuerpo: string[]
  pie?: string | null
  botones: BotonPlantillaIn[]
}

/** Plantilla de cotización del negocio (GET/PUT /cotizaciones/plantilla). Solo valores: el HTML vive en el servidor. */
export type DisenoCotizacion = 'clasico' | 'moderno'
export type FuenteCotizacion = 'sans' | 'serif' | 'moderna'
export type IvaModo = 'agregar' | 'incluido' | 'sin_iva'
export interface PlantillaCotizacionDatos {
  diseno: DisenoCotizacion
  color_primario: string
  color_secundario: string
  fuente: FuenteCotizacion
  razon_social: string
  rfc: string
  direccion: string
  telefono: string
  correo: string
  sitio_web: string
  condiciones: string
  pie: string
  vigencia_dias: number
  iva_modo: IvaModo
  /** Decimal: llega como texto. */
  tasa_iva: string | number
  moneda: 'MXN' | 'USD'
  prefijo_folio: string
}
export interface PlantillaCotizacion extends PlantillaCotizacionDatos {
  tiene_logo: boolean
  logo_version: string | null
  actualizado_en: string | null
}

export interface Cotizacion {
  id: string
  folio: string
  conversation_id: string | null
  user_id: string | null
  cliente_nombre: string
  emitida_por: string | null
  emitida_por_nombre: string | null
  emitida_por_agente: boolean
  moneda: string
  subtotal: string
  iva: string
  total: string
  vigencia_hasta: string
  estado: 'emitida' | 'enviada'
  created_at: string
  /** Calculada por la API con el día de hoy en la zona del negocio. */
  vencida: boolean
  /** Veces que se ha enviado al cliente (primer envío + reenvíos). */
  envios: number
}

export interface PartidaCotizacionDetalle {
  orden: number
  descripcion: string
  cantidad: string
  precio_unitario: string
  importe: string
}

export interface EnvioCotizacion {
  id: string
  created_at: string
  por_agente: boolean
  enviado_por_nombre: string | null
}

/** GET /cotizaciones/{id}: la cotización con sus partidas y cada envío. */
export interface CotizacionDetalle extends Cotizacion {
  notas: string
  iva_modo: IvaModo
  tasa_iva: string
  partidas: PartidaCotizacionDetalle[]
  historial_envios: EnvioCotizacion[]
}

// ---------- Avisos de cita por WhatsApp (GET /avisos-cita/config) ----------
export type EstadoPlantillaAviso = 'NO_CREADA' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAUSED' | 'DISABLED'

export interface FuncionAviso {
  tipo: 'recordatorio' | 'cancelacion'
  nombre: string
  texto: string
  activa: boolean
  estado_plantilla: EstadoPlantillaAviso
  motivo_rechazo: string | null
}

export interface ConfigAvisos {
  oferta: 'pendiente' | 'aceptada' | 'rechazada'
  calendario_activo: boolean
  numero_emisor_ok: boolean
  funciones: FuncionAviso[]
  mensaje: string | null
}

// ---------- Canal TikTok (GET /tiktok/estado, spec 002) ----------
export type SituacionTikTok = 'sin_vincular' | 'pendiente' | 'vinculada' | 'requiere_atencion'
export type MotivoAtencionTikTok = 'autorizacion_revocada' | 'fallas_sostenidas' | 'webhook_no_registrado'

export interface TikTokSesion {
  estado: 'pendiente' | 'completada' | 'fallida' | 'cancelada' | 'expirada'
  /** `vinculada` o `propio` (la cuenta ya era del negocio) cuando la sesión se completó. */
  resultado: 'vinculada' | 'propio' | null
  codigo: string | null
  mensaje: string | null
}

export interface TikTokCuenta {
  nombre_visible: string | null
  agente_activo: boolean
  vinculada_en: string
  webhook_registrado: boolean
}

/** Sin la familia en el plan la API solo manda estas dos claves y ningún dato de cuenta. */
export interface TikTokEstadoSinPlan {
  incluido_en_plan: false
  disponible: boolean
}

export interface TikTokEstadoConPlan {
  incluido_en_plan: true
  disponible: boolean
  estado: SituacionTikTok
  /** Texto libre del servidor: se traduce con `MOTIVOS_ATENCION`; uno desconocido cae a un texto genérico. */
  motivo_atencion: string | null
  cuenta: TikTokCuenta | null
  sesion: TikTokSesion | null
  mensajes_directos: 'pendiente_aprobacion' | 'activos'
  responder_a_respuestas: boolean
  max_caracteres_respuesta: number
}

export type TikTokEstado = TikTokEstadoSinPlan | TikTokEstadoConPlan

export interface TikTokDesconexion { desconectada: boolean; mensaje: string }
export interface TikTokBorrado { borrado: boolean; conteos: Record<string, number> }

// ---- Formularios del negocio (routers/formularios*.py) ----
export type TipoCampo = 'texto' | 'parrafo' | 'numero' | 'email' | 'telefono' | 'opcion' | 'multiple' | 'fecha' | 'si_no'
export interface CampoFormulario {
  id: string; tipo: TipoCampo; etiqueta: string; obligatorio: boolean; ayuda?: string; opciones?: string[]
}
export interface FormularioNegocio {
  id: string; titulo: string; descripcion: string | null; campos: CampoFormulario[]; mensaje_final: string | null
  slug: string; estado: 'borrador' | 'publicado' | 'cerrado'; creado_en: string; respuestas: number
}
export interface RespuestaFormulario { id: string; datos: Record<string, unknown>; por_envio: boolean; creado_en: string }
export interface CupoFormularios { cupo: number; usado: number; restante: number; envio_activo: boolean }
export interface ContactoFormulario { id: string; nombre: string | null; telefono: string }
export interface ResultadoEnvioFormulario {
  resultados: { telefono: string; estado: string }[]; enviados: number; fallidos: number; cupo: CupoFormularios
}
export interface FormularioPublico {
  titulo: string; descripcion: string | null; campos: CampoFormulario[]; mensaje_final: string | null; ya_respondido: boolean
}

// ---- Gestión de Negocio (routers/gestion_negocio.py). Los importes y cantidades llegan como texto (Decimal). ----
export interface ProductoGestion {
  id: string; nombre: string; sku: string | null; descripcion: string | null; categoria: string | null; unidad: string
  precio: string | null; costo: string | null; existencia: string; minimo: string; visible_clientes: boolean; actualizado_en: string
}
export interface ClienteGestion {
  id: string; nombre: string; telefono: string | null; correo: string | null; direccion: string | null; notas: string | null; actualizado_en: string
}
export interface PaginaGestion<T> { items: T[]; total: number }
export type AccionGestion = 'alta' | 'edicion' | 'baja' | 'entrada' | 'salida' | 'ajuste'
export interface MovimientoGestion {
  id: number; entidad: 'producto' | 'cliente' | 'configuracion'; entidad_id: string | null; entidad_nombre: string; accion: AccionGestion
  cantidad: string | null; existencia_antes: string | null; existencia_despues: string | null
  /** Producto: con valores. Cliente: solo el nombre del campo (`{}`), porque son datos personales. */
  cambios: Record<string, { antes?: unknown; despues?: unknown }>
  motivo: string | null; origen: 'portal' | 'agente'; actor_nombre: string; actor_telefono: string | null; creado_en: string
}
export interface ResumenGestion { productos: number; agotados: number; bajo_minimo: number; clientes: number }
export interface ConfigGestion {
  inventario_agente: boolean; clientes_agente: boolean; telefonos: { id: string; telefono: string; nombre: string }[]
}

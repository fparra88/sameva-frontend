import type { Caso } from '../tipos'

type Base = Omit<Caso, 'ruta'>

const base: Base[] = [
  {
    slug: 'refaccionarias-ferreterias',
    industria: 'Refaccionarias y ferreterías',
    h1: 'Agente de IA para refaccionarias y ferreterías',
    intro:
      'Tus clientes preguntan por una pieza, una medida o si tienes existencia, y esperan respuesta rápida. Dex atiende esas consultas por WhatsApp con la información de tu inventario y pasa a tu mostrador lo que requiere a una persona.',
    metaTitulo: 'IA para refaccionarias y ferreterías en WhatsApp | OperativAI',
    metaDescripcion:
      'Atiende consultas de precio y existencia por WhatsApp con un agente de IA conectado a tu inventario. Cotiza, da seguimiento y pasa a tu equipo lo importante.',
    dolores: [
      'Decenas de mensajes al día preguntando «¿tienes esta pieza?» o «¿a cómo el metro?».',
      'Cotizaciones que se retrasan porque el mostrador está ocupado atendiendo en persona.',
      'Clientes que preguntan por la noche o en fin de semana y ya no vuelven.',
      'Catálogos y listas de precios que hay que reenviar una y otra vez.',
    ],
    hace: [
      { t: 'Consulta tu inventario', d: 'Revisa tu hoja de Google o, según tu plan, la base de datos de tu negocio para responder precio y existencia con datos reales.' },
      { t: 'Cotiza por ti', d: 'Arma la cotización con los productos que pide el cliente y la deja registrada en su ficha.' },
      { t: 'Envía catálogos y fichas', d: 'Manda por WhatsApp los PDF o imágenes que tú cargaste, en el momento en que el cliente los necesita.' },
      { t: 'Pasa a tu equipo lo complicado', d: 'Devoluciones, pedidos especiales o piezas que no encuentra quedan marcados en la bandeja para que alguien los atienda.' },
    ],
    canales: ['whatsapp-ia'],
    faq: [
      { q: '¿El agente puede decir si tengo una pieza en existencia?', a: 'Sí, si conectas tu inventario. Puede consultar una hoja de Google y, según tu plan, la base de datos de tu negocio. Solo ve lo que tú autorices.' },
      { q: '¿Qué pasa si el cliente pide una pieza que no manejo?', a: 'Tú defines cómo responder. Puedes indicar que lo registre como pendiente o que pase la conversación a tu equipo.' },
      { q: '¿Puede mandar mi catálogo en PDF?', a: 'Sí. Cargas tus archivos en el portal, indicas cuándo enviar cada uno y el agente los manda por WhatsApp cuando corresponde.' },
    ],
    relacionados: ['tiendas-en-linea', 'inmobiliarias'],
  },
  {
    slug: 'consultorios-clinicas',
    industria: 'Consultorios y clínicas',
    h1: 'Agente de IA para consultorios y clínicas',
    intro:
      'Agendar, reprogramar y confirmar citas consume buena parte del día de recepción. Dex atiende a tus pacientes por WhatsApp, agenda según la disponibilidad real de tu equipo y deja los temas delicados en manos de una persona.',
    metaTitulo: 'IA para consultorios y clínicas: citas por WhatsApp | OperativAI',
    metaDescripcion:
      'Agenda y confirma citas por WhatsApp con un agente de IA que respeta la disponibilidad de tus especialistas y pasa a recepción lo que requiere atención humana.',
    dolores: [
      'Llamadas y mensajes constantes para agendar, mover o cancelar citas.',
      'Huecos en la agenda por pacientes que olvidan su cita.',
      'Preguntas repetidas sobre costos, ubicación, horarios y preparación para el estudio.',
      'Mensajes fuera de horario que nadie contesta hasta el día siguiente.',
    ],
    hace: [
      { t: 'Agenda con disponibilidad real', d: 'Ofrece horarios libres según los servicios y los horarios de cada especialista, y registra la cita en tu agenda.' },
      { t: 'Reprograma y cancela', d: 'El paciente puede mover o cancelar su cita desde la conversación, sin llamar a recepción.' },
      { t: 'Avisos de cita por WhatsApp', d: 'Con plantillas aprobadas por Meta, puedes enviar avisos y recordatorios de cita a tus pacientes.' },
      { t: 'Delega lo delicado', d: 'Tú defines qué temas debe pasar a una persona, como urgencias, resultados o dudas que requieren criterio de tu equipo.' },
    ],
    canales: ['whatsapp-ia', 'instagram-ia'],
    faq: [
      { q: '¿El agente da consejos médicos?', a: 'El agente responde con la información que tú le cargas sobre tus servicios, horarios y costos. Los temas que requieren criterio profesional los defines como casos que debe pasar a una persona de tu equipo.' },
      { q: '¿Cada especialista puede tener su propia agenda?', a: 'Sí. El calendario maneja proveedores con sus horarios semanales, descansos y días especiales, y cada uno ve y administra su propia disponibilidad.' },
      { q: '¿Puedo enviar recordatorios de cita?', a: 'Sí, mediante plantillas de WhatsApp aprobadas por Meta que configuras desde el portal.' },
    ],
    relacionados: ['salones-de-belleza', 'inmobiliarias'],
  },
  {
    slug: 'inmobiliarias',
    industria: 'Inmobiliarias',
    h1: 'Agente de IA para inmobiliarias y asesores de bienes raíces',
    intro:
      'Un prospecto que no recibe respuesta en minutos suele irse con otro asesor. Dex responde las primeras preguntas por WhatsApp, identifica qué busca cada persona y agenda la visita o la llamada con tu equipo.',
    metaTitulo: 'IA para inmobiliarias: atiende y agenda visitas | OperativAI',
    metaDescripcion:
      'Responde al instante a prospectos inmobiliarios por WhatsApp, califica su interés, agenda visitas y entrega al asesor conversaciones listas para cerrar.',
    dolores: [
      'Prospectos que preguntan por una propiedad fuera del horario de oficina.',
      'Asesores que gastan horas respondiendo lo mismo: precio, zona, disponibilidad.',
      'Seguimientos que se olvidan y prospectos que se enfrían.',
      'Dificultad para saber qué conversaciones valen la pena atender primero.',
    ],
    hace: [
      { t: 'Responde las primeras dudas', d: 'Contesta sobre propiedades, zonas y condiciones con la información que tú cargas, a cualquier hora.' },
      { t: 'Agenda visitas', d: 'Propone horarios disponibles y registra la visita en la agenda de tu equipo.' },
      { t: 'Ordena tu embudo', d: 'Cada conversación se liga a una ficha con su etapa, el asesor asignado y los pendientes de seguimiento.' },
      { t: 'Envía fichas y brochures', d: 'Manda por WhatsApp los PDF o imágenes de cada desarrollo cuando el prospecto los pide.' },
    ],
    canales: ['whatsapp-ia', 'instagram-ia'],
    faq: [
      { q: '¿Puedo asignar prospectos a distintos asesores?', a: 'Sí. Desde la bandeja asignas cada conversación a un vendedor y ves en qué etapa del embudo está cada prospecto.' },
      { q: '¿El agente puede negociar el precio?', a: 'Tú decides qué puede responder y qué no. Las negociaciones y los casos especiales los puedes configurar para que pasen a un asesor.' },
      { q: '¿Atiende también prospectos que llegan por Instagram?', a: 'Sí. Los mensajes directos de Instagram llegan a la misma bandeja que WhatsApp, con el historial de cada persona.' },
    ],
    relacionados: ['consultorios-clinicas', 'tiendas-en-linea'],
  },
  {
    slug: 'restaurantes',
    industria: 'Restaurantes',
    h1: 'Agente de IA para restaurantes y cafeterías',
    intro:
      'En hora pico nadie tiene tiempo de contestar el celular. Dex responde por WhatsApp e Instagram dudas de menú, horarios y ubicación, y pasa a tu equipo las reservaciones y pedidos que requieren confirmación.',
    metaTitulo: 'IA para restaurantes: atención por WhatsApp e Instagram | OperativAI',
    metaDescripcion:
      'Contesta dudas de menú, horarios y ubicación por WhatsApp e Instagram con un agente de IA, incluso en hora pico, y pasa a tu equipo lo que necesita confirmación.',
    dolores: [
      'Mensajes sin contestar durante el servicio, justo cuando más llegan.',
      'Las mismas preguntas de siempre: horario, ubicación, menú, si aceptan tarjeta.',
      'Reservaciones que se pierden entre llamadas, mensajes y notas.',
      'Clientes que escriben por Instagram y nadie ve el mensaje a tiempo.',
    ],
    hace: [
      { t: 'Responde lo de siempre', d: 'Horarios, ubicación, menú y políticas, con la información que tú cargas y el tono de tu restaurante.' },
      { t: 'Agenda reservaciones', d: 'Si usas el calendario del portal, registra reservaciones según la disponibilidad que configures.' },
      { t: 'Comparte tu menú', d: 'Envía tu menú en PDF o imagen por WhatsApp cuando el cliente lo pide.' },
      { t: 'Pasa lo importante a tu equipo', d: 'Eventos, pedidos grandes y quejas quedan marcados en la bandeja para que una persona los atienda.' },
    ],
    canales: ['whatsapp-ia', 'instagram-ia'],
    faq: [
      { q: '¿Puede tomar pedidos a domicilio?', a: 'Puede orientar al cliente y registrar su solicitud, pero te recomendamos definir qué pedidos debe confirmar una persona de tu equipo. Lo configuras en las reglas de delegación.' },
      { q: '¿Atiende fuera del horario del restaurante?', a: 'Sí, el agente responde a cualquier hora con la información de tu negocio.' },
      { q: '¿Funciona para varias sucursales?', a: 'Puedes conectar varios números de WhatsApp, cada uno con su propia configuración de agente, y ver todo en una sola bandeja.' },
    ],
    relacionados: ['salones-de-belleza', 'tiendas-en-linea'],
  },
  {
    slug: 'salones-de-belleza',
    industria: 'Salones de belleza',
    h1: 'Agente de IA para salones de belleza y estéticas',
    intro:
      'Mientras tu equipo atiende a una clienta, el celular no deja de sonar. Dex agenda las citas por WhatsApp e Instagram según la disponibilidad de cada estilista, y tu agenda se mantiene al día sin interrumpir el servicio.',
    metaTitulo: 'IA para salones de belleza: agenda citas por WhatsApp | OperativAI',
    metaDescripcion:
      'Agenda citas de tu salón por WhatsApp e Instagram con un agente de IA que respeta los horarios de cada estilista y confirma sin interrumpir tu servicio.',
    dolores: [
      'Mensajes de agenda que llegan mientras estás con una clienta.',
      'Citas que se cruzan o se pierden entre libretas, mensajes y llamadas.',
      'Clientas que preguntan precios por Instagram y no reciben respuesta.',
      'Cancelaciones de último momento que dejan huecos en el día.',
    ],
    hace: [
      { t: 'Agenda por estilista', d: 'Cada proveedor tiene sus horarios y servicios; el agente ofrece solo horarios realmente disponibles.' },
      { t: 'Responde precios y servicios', d: 'Contesta qué incluye cada servicio, cuánto cuesta y cuánto dura, con tu información.' },
      { t: 'Atiende Instagram y WhatsApp', d: 'Los mensajes de ambos canales llegan a una sola bandeja, con el historial de cada clienta.' },
      { t: 'Reprograma sin llamadas', d: 'La clienta puede mover o cancelar su cita desde la misma conversación.' },
    ],
    canales: ['instagram-ia', 'whatsapp-ia'],
    faq: [
      { q: '¿Cada estilista puede tener su propia agenda?', a: 'Sí. Cada proveedor tiene sus horarios semanales, descansos y días especiales, y solo ve su propia disponibilidad.' },
      { q: '¿Puede enviar recordatorios de cita?', a: 'Sí, con plantillas de WhatsApp aprobadas por Meta que configuras desde el portal.' },
      { q: '¿Qué pasa si una clienta quiere algo que no está en mis servicios?', a: 'Tú decides cómo responder: puede explicar lo que sí ofreces o pasar la conversación a tu equipo.' },
    ],
    relacionados: ['consultorios-clinicas', 'restaurantes'],
  },
  {
    slug: 'tiendas-en-linea',
    industria: 'Tiendas en línea',
    h1: 'Agente de IA para tiendas en línea y vendedores por redes sociales',
    intro:
      'Si vendes por Instagram, Facebook o WhatsApp, cada mensaje sin respuesta es una venta en riesgo. Dex atiende dudas de producto, tallas, envíos y formas de pago, y entrega a tu equipo los clientes listos para comprar.',
    metaTitulo: 'IA para tiendas en línea: vende por Instagram y WhatsApp | OperativAI',
    metaDescripcion:
      'Atiende dudas de producto, envíos y pagos en Instagram, Facebook y WhatsApp con un agente de IA y entrega a tu equipo los clientes listos para comprar.',
    dolores: [
      'Mensajes de «¿precio?» y «¿hay en talla M?» que se acumulan en varias bandejas.',
      'Clientes que preguntan por envíos y formas de pago antes de decidir.',
      'Conversaciones dispersas entre Instagram, Facebook y WhatsApp.',
      'Seguimientos a clientes interesados que nunca se hacen.',
    ],
    hace: [
      { t: 'Una sola bandeja', d: 'WhatsApp, Instagram y Facebook llegan al mismo lugar, con el historial de cada cliente.' },
      { t: 'Responde dudas de producto', d: 'Atiende precios, disponibilidad, envíos y formas de pago con la información que tú cargas.' },
      { t: 'Seguimiento a interesados', d: 'Cada conversación tiene su etapa en el embudo y fechas de seguimiento para no perder ventas.' },
      { t: 'Pasa el cierre a tu equipo', d: 'Cuando el cliente está listo para comprar o tiene un caso especial, la conversación queda marcada para una persona.' },
    ],
    canales: ['instagram-ia', 'whatsapp-ia'],
    faq: [
      { q: '¿Se conecta con mi tienda en línea?', a: 'El agente puede consultar tus hojas de Google y, según tu plan, la base de datos de tu negocio. Cuéntanos qué plataforma usas y lo revisamos en el diagnóstico.' },
      { q: '¿Atiende Facebook Messenger?', a: 'Sí. Además de WhatsApp e Instagram, el agente atiende Facebook Messenger y todo llega a la misma bandeja.' },
      { q: '¿Quién cierra la venta?', a: 'Cuando el cliente está listo para comprar, la conversación queda marcada y tu equipo la toma para cerrar la venta y cobrar con tu método habitual.' },
    ],
    relacionados: ['refaccionarias-ferreterias', 'restaurantes'],
  },
]

export const CASOS: Caso[] = base.map((c) => ({ ...c, ruta: `/casos-de-uso/${c.slug}` }))
export const CASO_POR_SLUG = new Map(CASOS.map((c) => [c.slug, c]))

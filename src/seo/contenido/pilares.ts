import type { Pilar, SlugPilar } from '../tipos'

export const PILARES: Record<SlugPilar, Pilar> = {
  'whatsapp-ia': {
    slug: 'whatsapp-ia',
    ruta: '/whatsapp-ia',
    nombre: 'WhatsApp con IA',
    eyebrow: 'AGENTE DE IA PARA WHATSAPP',
    h1: 'Un agente de IA que atiende tu WhatsApp Business por ti',
    intro:
      'Dex responde a tus clientes en WhatsApp, cotiza, agenda citas y da seguimiento a cada conversación. Cuando el tema requiere a una persona, se lo pasa a tu equipo con todo el contexto. Todo se administra desde un solo portal.',
    metaTitulo: 'Agente de IA para WhatsApp Business en México | OperativAI',
    metaDescripcion:
      'Automatiza la atención en WhatsApp con un agente de IA que responde, cotiza, agenda citas y pasa a una persona cuando hace falta. Conéctalo desde tu portal.',
    beneficios: [
      { t: 'Responde al momento, a cualquier hora', d: 'Tus clientes reciben respuesta aunque tu equipo esté ocupado o fuera de horario, con la información de tu negocio y el tono que tú definas.' },
      { t: 'Cotiza y consulta tu información', d: 'El agente puede consultar tus hojas de Google y, según tu plan, la base de datos de tu negocio para responder con datos reales y no con suposiciones.' },
      { t: 'Agenda citas en tu calendario', d: 'Ofrece horarios disponibles según tus servicios y proveedores, y registra la cita sin que tengas que intervenir.' },
      { t: 'Envía archivos y plantillas', d: 'Manda catálogos, cotizaciones u otros documentos por WhatsApp y usa plantillas aprobadas por Meta cuando la ventana de 24 horas ya se cerró.' },
      { t: 'Entiende notas de voz e imágenes', d: 'Según tu plan, transcribe notas de voz y analiza fotos y documentos que tu cliente envía, para que nadie tenga que repetir lo que ya dijo.' },
      { t: 'Tú tomas el control cuando quieras', d: 'Desde la bandeja tomas cualquier conversación, la asignas a un vendedor o la regresas a la IA. Si el agente delega, tu equipo lo ve marcado.' },
    ],
    pasos: [
      { t: 'Crea tu cuenta', d: 'Te registras en el portal y eliges el plan que te acomode.' },
      { t: 'Conecta tu número', d: 'Vinculas tu WhatsApp Business desde el portal; nuestro equipo te acompaña en la implementación.' },
      { t: 'Enséñale a tu agente', d: 'Cargas la información de tu negocio, tus servicios y las reglas de cuándo pasar con una persona.' },
      { t: 'Pruébalo y actívalo', d: 'Lo pruebas en el portal sin enviar nada a clientes reales y, cuando estés conforme, empieza a atender.' },
    ],
    faq: [
      { q: '¿Necesito WhatsApp Business API para usar el agente?', a: 'Conectas tu número desde el portal y nuestro equipo te guía en el proceso. Si tu número aún no está en la API de WhatsApp Business, te indicamos cómo prepararlo durante la implementación.' },
      { q: '¿El agente puede equivocarse o inventar información?', a: 'El agente responde con la información que tú le cargas y con las herramientas que activas. Tú defines qué temas debe pasar a una persona y puedes revisar todas las conversaciones en la bandeja y tomar el control cuando quieras.' },
      { q: '¿Qué pasa cuando el cliente quiere hablar con una persona?', a: 'El agente delega la conversación a tu equipo, avisa al cliente que un colaborador lo atenderá y la conversación queda marcada en tu bandeja para que alguien la tome.' },
      { q: '¿Puedo seguir usando WhatsApp con mi equipo?', a: 'Sí. Tu equipo responde desde la bandeja del portal junto con el agente, y puedes asignar conversaciones a vendedores específicos.' },
      { q: '¿Cuánto cuesta?', a: 'Los planes se pagan mensualmente en pesos mexicanos, con IVA incluido y sin plazo forzoso. Consulta los precios vigentes en la sección de precios de la página principal.' },
    ],
    casos: ['refaccionarias-ferreterias', 'consultorios-clinicas', 'inmobiliarias'],
    hermano: 'instagram-ia',
  },

  'instagram-ia': {
    slug: 'instagram-ia',
    ruta: '/instagram-ia',
    nombre: 'Instagram con IA',
    eyebrow: 'AGENTE DE IA PARA INSTAGRAM',
    h1: 'Atiende los mensajes directos de Instagram con un agente de IA',
    intro:
      'Los clientes llegan por Instagram con dudas de precio, disponibilidad o ubicación. Dex responde en tus mensajes directos, califica el interés y pasa a tu equipo las conversaciones que ya están listas para cerrar.',
    metaTitulo: 'Agente de IA para Instagram Direct | OperativAI',
    metaDescripcion:
      'Responde los mensajes directos de Instagram con un agente de IA que atiende dudas, da seguimiento a prospectos y pasa a una persona cuando hace falta.',
    beneficios: [
      { t: 'No pierdas prospectos en el Direct', d: 'Cada mensaje recibe respuesta con la información de tu negocio, sin depender de que alguien lo vea a tiempo.' },
      { t: 'Misma bandeja que tus otros canales', d: 'Instagram, WhatsApp y Facebook llegan a una sola bandeja, con el historial de cada cliente a la mano.' },
      { t: 'Seguimiento de cada prospecto', d: 'Cada conversación se liga a una ficha con su etapa en el embudo, el vendedor asignado y los pendientes de seguimiento.' },
      { t: 'Reglas claras de delegación', d: 'Tú decides qué temas atiende el agente y cuáles pasan a una persona, como reclamos, descuentos especiales o casos delicados.' },
      { t: 'Con la voz de tu marca', d: 'Configuras el tono y las instrucciones del agente para que hable como tu negocio y no como un bot genérico.' },
      { t: 'Prueba antes de activar', d: 'Simulas conversaciones desde el portal para ver cómo respondería, sin enviar nada a tus clientes.' },
    ],
    pasos: [
      { t: 'Crea tu cuenta', d: 'Te registras en el portal y eliges tu plan.' },
      { t: 'Vincula tu cuenta de Instagram', d: 'Conectas tu cuenta desde la sección de Canales del portal.' },
      { t: 'Configura al agente', d: 'Defines la información de tu negocio, el tono y cuándo debe pasar con una persona.' },
      { t: 'Actívalo', d: 'Lo pruebas en el portal y lo activas para empezar a atender tus mensajes directos.' },
    ],
    faq: [
      { q: '¿Funciona con cualquier cuenta de Instagram?', a: 'Se conecta desde el portal, en la sección de Canales. Nuestro equipo te indica qué requisitos debe cumplir tu cuenta durante la implementación.' },
      { q: '¿Puedo responder yo mismo en Instagram?', a: 'Sí. Desde la bandeja del portal tomas cualquier conversación cuando quieras y la regresas a la IA al terminar.' },
      { q: '¿El agente atiende también comentarios?', a: 'Hoy el agente atiende mensajes directos. Los comentarios públicos de tus publicaciones los sigues manejando tú.' },
      { q: '¿Puedo usar un solo agente para varios canales?', a: 'Sí. Instagram y Facebook comparten una configuración de agente, y WhatsApp puede tener la suya por número. Todo llega a la misma bandeja.' },
    ],
    casos: ['salones-de-belleza', 'tiendas-en-linea', 'restaurantes'],
    hermano: 'whatsapp-ia',
  },
}

export const LISTA_PILARES: Pilar[] = [PILARES['whatsapp-ia'], PILARES['instagram-ia']]

import { FAQ } from '../lib/contenido'
import { CASOS } from './contenido/casos'
import { LISTA_PILARES } from './contenido/pilares'
import { breadcrumb, faqPage, organizacion, software } from './jsonld'
import type { Faq } from './tipos'

export { SITIO, IMAGEN_OG, urlAbsoluta, canonicalDe } from './sitio'

export interface MetaRuta {
  ruta: string
  titulo: string
  descripcion: string
  /** Datos estructurados (JSON-LD) de la página. */
  jsonld: object[]
  /** Imágenes críticas a precargar (LCP). */
  precargas?: string[]
  prioridad: number
  frecuencia: 'weekly' | 'monthly' | 'yearly'
}

const DESC_SOFTWARE =
  'Agentes de IA que atienden, cotizan y agendan por WhatsApp, Instagram y Facebook, con un portal para administrar conversaciones, agenda y seguimiento de clientes.'

function comercial(faqs: Faq[], migas: { nombre: string; ruta: string }[], desc = DESC_SOFTWARE): object[] {
  return [
    organizacion(),
    software(desc),
    ...(faqs.length ? [faqPage(faqs)] : []),
    ...(migas.length ? [breadcrumb(migas)] : []),
  ]
}

const INICIO = { nombre: 'Inicio', ruta: '/' }
const HUB = { nombre: 'Casos de uso', ruta: '/casos-de-uso' }

const legal = (ruta: string, titulo: string, descripcion: string): MetaRuta => ({
  ruta, titulo: `${titulo} · OperativAI`, descripcion, jsonld: [organizacion()], prioridad: 0.3, frecuencia: 'yearly',
})

export const RUTAS_PUBLICAS: MetaRuta[] = [
  {
    ruta: '/',
    titulo: 'OperativAI — Atención con IA en WhatsApp, Instagram y Facebook',
    descripcion:
      'OperativAI: agentes de IA que atienden, cotizan y agendan por WhatsApp, Instagram y Facebook, conectados a tu operación. Integración fácil para pymes en México.',
    jsonld: comercial(FAQ, []),
    precargas: ['/imagenes/dex-saluda.webp'],
    prioridad: 1,
    frecuencia: 'weekly',
  },
  ...LISTA_PILARES.map((p): MetaRuta => ({
    ruta: p.ruta,
    titulo: p.metaTitulo,
    descripcion: p.metaDescripcion,
    jsonld: comercial(p.faq, [INICIO, { nombre: p.nombre, ruta: p.ruta }], p.metaDescripcion),
    prioridad: 0.9,
    frecuencia: 'monthly',
  })),
  {
    ruta: '/casos-de-uso',
    titulo: 'Casos de uso del agente de IA por industria | OperativAI',
    descripcion:
      'Mira cómo un agente de IA atiende a clientes por WhatsApp e Instagram en refaccionarias, clínicas, inmobiliarias, restaurantes, salones y tiendas en línea.',
    jsonld: comercial([], [INICIO, HUB]),
    prioridad: 0.8,
    frecuencia: 'monthly',
  },
  ...CASOS.map((c): MetaRuta => ({
    ruta: c.ruta,
    titulo: c.metaTitulo,
    descripcion: c.metaDescripcion,
    jsonld: comercial(c.faq, [INICIO, HUB, { nombre: c.industria, ruta: c.ruta }], c.metaDescripcion),
    prioridad: 0.7,
    frecuencia: 'monthly',
  })),
  legal('/terminosycondiciones', 'Términos y condiciones', 'Términos y condiciones de uso de la plataforma OperativAI.'),
  legal('/avisodeprivacidad', 'Aviso de privacidad', 'Aviso de privacidad de OperativAI: qué datos tratamos y con qué finalidad.'),
  legal('/eliminacion-datos', 'Eliminación de datos', 'Cómo solicitar la eliminación de tus datos en OperativAI.'),
]

const POR_RUTA = new Map(RUTAS_PUBLICAS.map((r) => [r.ruta, r]))

/** Quita barra final y query/hash; '' se vuelve '/'. */
export const normalizarRuta = (p: string) => (p.split(/[?#]/)[0].replace(/\/+$/, '') || '/')

export const metaDeRuta = (p: string): MetaRuta | undefined => POR_RUTA.get(normalizarRuta(p))

/** Prefijos privados: no se indexan ni se rastrean. */
export const PREFIJOS_PRIVADOS = ['/portal', '/gerencia', '/soporte', '/acceso-soporte', '/conectar', '/canales', '/suscripcion', '/pagos', '/cobros', '/api', '/socket.io']

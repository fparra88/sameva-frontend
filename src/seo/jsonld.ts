import type { Faq } from './tipos'
import { SITIO, urlAbsoluta } from './sitio'

const ORG_ID = `${SITIO}/#organizacion`

export const organizacion = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': ORG_ID,
  name: 'OperativAI',
  url: `${SITIO}/`,
  logo: `${SITIO}/imagenes/OperativAI-logo.png`,
  description: 'Plataforma de agentes de IA para atender, vender y operar negocios por WhatsApp, Instagram y Facebook.',
  areaServed: 'MX',
  address: { '@type': 'PostalAddress', addressLocality: 'Guadalajara', addressCountry: 'MX' },
})

export const software = (descripcion: string) => ({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'OperativAI',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  inLanguage: 'es-MX',
  url: `${SITIO}/`,
  description: descripcion,
  publisher: { '@id': ORG_ID },
})

export const faqPage = (faqs: Faq[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
})

export const breadcrumb = (migas: { nombre: string; ruta: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: migas.map((m, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: m.nombre,
    item: m.ruta === '/' ? `${SITIO}/` : urlAbsoluta(m.ruta),
  })),
})

export interface Faq { q: string; a: string }
export interface Punto { t: string; d: string }

export type SlugPilar = 'whatsapp-ia' | 'instagram-ia'

/** Página pilar por canal: /whatsapp-ia, /instagram-ia. */
export interface Pilar {
  slug: SlugPilar
  ruta: string
  /** Nombre corto para enlaces y migas. */
  nombre: string
  eyebrow: string
  h1: string
  intro: string
  metaTitulo: string
  metaDescripcion: string
  beneficios: Punto[]
  pasos: Punto[]
  faq: Faq[]
  /** Slugs de casos de uso que se destacan en la página. */
  casos: string[]
  /** El otro canal, para enlazar entre pilares. */
  hermano: SlugPilar
}

/** Página long-tail por industria: /casos-de-uso/:slug. */
export interface Caso {
  slug: string
  ruta: string
  industria: string
  h1: string
  intro: string
  metaTitulo: string
  metaDescripcion: string
  dolores: string[]
  hace: Punto[]
  canales: SlugPilar[]
  faq: Faq[]
  /** Slugs de otros casos para enlazado interno. */
  relacionados: string[]
}

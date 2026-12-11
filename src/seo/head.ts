import { IMAGEN_OG, SITIO, canonicalDe } from './sitio'
import type { MetaRuta } from './rutas'

export interface EtiquetaMeta { atributo: 'name' | 'property'; clave: string; contenido: string }

export const ROBOTS_INDEXAR = 'index,follow,max-image-preview:large'
export const ROBOTS_NO_INDEXAR = 'noindex,nofollow'

/** Metas de una ruta pública (la comparten el prerender y el cliente). */
export function metasDe(m: MetaRuta): EtiquetaMeta[] {
  const imagen = `${SITIO}${IMAGEN_OG}`
  return [
    { atributo: 'name', clave: 'description', contenido: m.descripcion },
    { atributo: 'name', clave: 'robots', contenido: ROBOTS_INDEXAR },
    { atributo: 'property', clave: 'og:type', contenido: 'website' },
    { atributo: 'property', clave: 'og:site_name', contenido: 'OperativAI' },
    { atributo: 'property', clave: 'og:locale', contenido: 'es_MX' },
    { atributo: 'property', clave: 'og:title', contenido: m.titulo },
    { atributo: 'property', clave: 'og:description', contenido: m.descripcion },
    { atributo: 'property', clave: 'og:url', contenido: canonicalDe(m.ruta) },
    { atributo: 'property', clave: 'og:image', contenido: imagen },
    { atributo: 'property', clave: 'og:image:width', contenido: '1200' },
    { atributo: 'property', clave: 'og:image:height', contenido: '630' },
    { atributo: 'name', clave: 'twitter:card', contenido: 'summary_large_image' },
    { atributo: 'name', clave: 'twitter:title', contenido: m.titulo },
    { atributo: 'name', clave: 'twitter:description', contenido: m.descripcion },
    { atributo: 'name', clave: 'twitter:image', contenido: imagen },
  ]
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** JSON para <script type="application/ld+json">: escapa "<" para que nada cierre el script. */
export const jsonSeguro = (o: object) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

/** HTML que el prerender inserta en <head>. */
export function headHtml(m: MetaRuta): string {
  const l: string[] = [`<title>${esc(m.titulo)}</title>`]
  for (const t of metasDe(m)) l.push(`<meta ${t.atributo}="${t.clave}" content="${esc(t.contenido)}" />`)
  l.push(`<link rel="canonical" href="${esc(canonicalDe(m.ruta))}" />`)
  for (const img of m.precargas ?? []) l.push(`<link rel="preload" as="image" href="${esc(img)}" fetchpriority="high" />`)
  for (const o of m.jsonld) l.push(`<script type="application/ld+json" data-seo-ld>${jsonSeguro(o)}</script>`)
  return l.join('\n    ')
}

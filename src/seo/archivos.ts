import { PREFIJOS_PRIVADOS, RUTAS_PUBLICAS } from './rutas'
import { SITIO, canonicalDe } from './sitio'

const escXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** sitemap.xml con todas las rutas públicas indexables (sale de RUTAS_PUBLICAS). Sin lastmod: no tenemos fecha real de cambio por página. */
export function sitemapXml(): string {
  const urls = RUTAS_PUBLICAS.map(
    (r) => `  <url>\n    <loc>${escXml(canonicalDe(r.ruta))}</loc>\n    <changefreq>${r.frecuencia}</changefreq>\n    <priority>${r.prioridad.toFixed(1)}</priority>\n  </url>`,
  )
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

/** robots.txt: permite el sitio público y excluye portal, gerencia y rutas técnicas. */
export function robotsTxt(): string {
  const bloqueadas = PREFIJOS_PRIVADOS.map((p) => `Disallow: ${p}`)
  return ['User-agent: *', 'Allow: /', ...bloqueadas, '', `Sitemap: ${SITIO}/sitemap.xml`, ''].join('\n')
}

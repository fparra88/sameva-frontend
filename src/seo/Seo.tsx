import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { ROBOTS_NO_INDEXAR, jsonSeguro, metasDe } from './head'
import { canonicalDe } from './sitio'
import { metaDeRuta } from './rutas'

function upsert(selector: string, crear: () => HTMLElement, poner: (el: HTMLElement) => void) {
  let el = document.head.querySelector<HTMLElement>(selector)
  if (!el) { el = crear(); document.head.appendChild(el) }
  poner(el)
}

/**
 * Mantiene <head> al navegar dentro de la SPA. El HTML que ve un crawler ya trae esto
 * (lo escribe scripts/prerender.mjs); este componente solo evita que, al pasar de la landing
 * al portal o entre páginas, queden metas viejas. Fuera de las rutas públicas pone noindex.
 */
export function Seo() {
  const { pathname } = useLocation()
  useEffect(() => {
    const m = metaDeRuta(pathname)
    const robots = (contenido: string) =>
      upsert('meta[name="robots"]', () => Object.assign(document.createElement('meta'), { name: 'robots' }), (el) => el.setAttribute('content', contenido))
    if (!m) { robots(ROBOTS_NO_INDEXAR); return }

    document.title = m.titulo
    for (const t of metasDe(m)) {
      upsert(`meta[${t.atributo}="${t.clave}"]`, () => { const e = document.createElement('meta'); e.setAttribute(t.atributo, t.clave); return e }, (el) => el.setAttribute('content', t.contenido))
    }
    upsert('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), (el) => el.setAttribute('href', canonicalDe(m.ruta)))
    document.head.querySelectorAll('script[data-seo-ld]').forEach((n) => n.remove())
    for (const o of m.jsonld) {
      const s = document.createElement('script')
      s.type = 'application/ld+json'
      s.setAttribute('data-seo-ld', '')
      s.textContent = jsonSeguro(o)
      document.head.appendChild(s)
    }
  }, [pathname])
  return null
}

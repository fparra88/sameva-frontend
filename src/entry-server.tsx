import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import App from './App'

/** HTML de la app para una ruta pública (lo usa scripts/prerender.mjs). */
export function render(url: string): string {
  return renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>,
  )
}

export { RUTAS_PUBLICAS } from './seo/rutas'
export { headHtml } from './seo/head'
export { sitemapXml, robotsTxt } from './seo/archivos'

// Prerender de las rutas públicas (se corre después de `vite build`, ver scripts/build.mjs).
//
// 1. Compila src/entry-server.tsx con la API SSR de Vite (a node_modules/.tmp, fuera de dist/).
// 2. Por cada ruta de RUTAS_PUBLICAS genera dist/<ruta>.html: el HTML completo de la página dentro de
//    #root (marcado con data-ssr para que main.tsx sepa que debe hidratar), con su <title>, metas,
//    canonical, Open Graph y JSON-LD en <head>.
// 3. dist/index.html pasa a ser la landing prerenderizada y la versión vacía de la SPA se guarda como
//    dist/_app.html (con noindex): es el fallback de nginx para /portal/*, /gerencia/*, etc.
// 4. Escribe dist/sitemap.xml y dist/robots.txt desde el mismo registro de rutas.
//
// Si algo falla el proceso sale con error y el build falla (no se publica un sitio a medias).
import { build } from 'vite'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const raiz = resolve(import.meta.dirname, '..')
const dist = join(raiz, 'dist')
const salidaSsr = join(raiz, 'node_modules', '.tmp', 'ssr')

await rm(salidaSsr, { recursive: true, force: true })
await build({
  root: raiz,
  logLevel: 'warn',
  build: { ssr: 'src/entry-server.tsx', outDir: salidaSsr, emptyOutDir: true, rollupOptions: { output: { entryFileNames: 'entry-server.mjs' } } },
  // El barrel de iconos se empaqueta: evita resolver su carpeta de ESM desde Node.
  ssr: { noExternal: ['@phosphor-icons/react'] },
})
const ssr = await import(pathToFileURL(join(salidaSsr, 'entry-server.mjs')).href)

const plantilla = await readFile(join(dist, 'index.html'), 'utf8')
if (!plantilla.includes('<div id="root"></div>')) throw new Error('dist/index.html no tiene <div id="root"></div>: ¿cambió index.html?')

// Estas dos etiquetas las reemplaza cada página con las suyas.
const sinTitulo = plantilla.replace(/<title>[\s\S]*?<\/title>\s*/, '').replace(/<meta name="description"[^>]*>\s*/, '')
if (sinTitulo === plantilla) throw new Error('No se encontró <title>/<meta description> en dist/index.html')

// Fallback de SPA para rutas privadas: sin contenido y sin indexar.
await writeFile(join(dist, '_app.html'), plantilla.replace('</head>', '    <meta name="robots" content="noindex,nofollow" />\n  </head>'))

for (const meta of ssr.RUTAS_PUBLICAS) {
  const cuerpo = ssr.render(meta.ruta)
  if (cuerpo.length < 500 || !/<h1[\s>]/.test(cuerpo)) throw new Error(`Prerender de ${meta.ruta} sin contenido (¿falló la hidratación o un Suspense?)`)
  const html = sinTitulo
    .replace('</head>', `    ${ssr.headHtml(meta)}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root" data-ssr="${meta.ruta}">${cuerpo}</div>`)
  const destino = meta.ruta === '/' ? join(dist, 'index.html') : join(dist, `${meta.ruta.slice(1)}.html`)
  await mkdir(dirname(destino), { recursive: true })
  await writeFile(destino, html)
  console.log(`  prerender ${meta.ruta}  (${(html.length / 1024).toFixed(1)} kB)`)
}

await writeFile(join(dist, 'sitemap.xml'), ssr.sitemapXml())
await writeFile(join(dist, 'robots.txt'), ssr.robotsTxt())
console.log(`✓ prerender: ${ssr.RUTAS_PUBLICAS.length} rutas, sitemap.xml y robots.txt`)

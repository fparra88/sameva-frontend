import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { normalizarRuta } from './seo/rutas'
import './index.css'

const raiz = document.getElementById('root')!
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)

// scripts/prerender.mjs marca con data-ssr la ruta con la que generó el HTML. Solo si coincide con la URL
// actual se hidrata; en cualquier otro caso (portal, fallback de SPA, dev) se monta desde cero.
if (raiz.dataset.ssr === normalizarRuta(window.location.pathname)) {
  hydrateRoot(raiz, app)
} else {
  raiz.textContent = ''
  createRoot(raiz).render(app)
}

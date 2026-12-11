/** Dominio público, sin barra final. Se fija al compilar con VITE_SITIO_URL. */
export const SITIO = ((import.meta.env.VITE_SITIO_URL as string | undefined) || 'https://operativai.mx').replace(/\/+$/, '')
export const IMAGEN_OG = '/imagenes/og-operativai.jpg'

export const urlAbsoluta = (ruta: string) => (ruta === '/' ? SITIO : `${SITIO}${ruta}`)
/** Canonical: la raíz lleva barra final; el resto va sin ella (así las sirve nginx). */
export const canonicalDe = (ruta: string) => (ruta === '/' ? `${SITIO}/` : urlAbsoluta(ruta))

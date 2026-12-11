import { describe, expect, it } from 'vitest'
import { robotsTxt, sitemapXml } from './archivos'
import { CASOS } from './contenido/casos'
import { LISTA_PILARES } from './contenido/pilares'
import { headHtml, jsonSeguro } from './head'
import { PREFIJOS_PRIVADOS, RUTAS_PUBLICAS, metaDeRuta, normalizarRuta } from './rutas'

describe('registro de rutas públicas', () => {
  it('no repite rutas', () => {
    const rutas = RUTAS_PUBLICAS.map((r) => r.ruta)
    expect(new Set(rutas).size).toBe(rutas.length)
  })

  it('ninguna ruta pública cae en un prefijo privado', () => {
    for (const r of RUTAS_PUBLICAS) {
      expect(PREFIJOS_PRIVADOS.some((p) => r.ruta === p || r.ruta.startsWith(`${p}/`))).toBe(false)
    }
  })

  it('cada página tiene title y description de longitud razonable', () => {
    for (const r of RUTAS_PUBLICAS) {
      expect(r.titulo.length, r.ruta).toBeGreaterThan(10)
      expect(r.titulo.length, `${r.ruta} title`).toBeLessThanOrEqual(70)
      expect(r.descripcion.length, `${r.ruta} description`).toBeGreaterThanOrEqual(50)
      expect(r.descripcion.length, `${r.ruta} description`).toBeLessThanOrEqual(170)
    }
  })

  it('los títulos y descripciones no se repiten entre páginas', () => {
    const t = RUTAS_PUBLICAS.map((r) => r.titulo)
    const d = RUTAS_PUBLICAS.map((r) => r.descripcion)
    expect(new Set(t).size).toBe(t.length)
    expect(new Set(d).size).toBe(d.length)
  })

  it('normaliza barra final, query y hash', () => {
    expect(normalizarRuta('/whatsapp-ia/')).toBe('/whatsapp-ia')
    expect(normalizarRuta('/casos-de-uso?x=1#a')).toBe('/casos-de-uso')
    expect(normalizarRuta('')).toBe('/')
    expect(metaDeRuta('/portal/bandeja')).toBeUndefined()
  })
})

describe('contenido SEO', () => {
  it('los casos y pilares enlazan solo a páginas que existen', () => {
    const slugs = new Set(CASOS.map((c) => c.slug))
    for (const c of CASOS) {
      for (const s of c.relacionados) expect(slugs.has(s), `${c.slug} -> ${s}`).toBe(true)
      expect(c.relacionados).not.toContain(c.slug)
      expect(c.faq.length).toBeGreaterThanOrEqual(3)
      expect(c.canales.length).toBeGreaterThan(0)
    }
    for (const p of LISTA_PILARES) {
      for (const s of p.casos) expect(slugs.has(s), `${p.slug} -> ${s}`).toBe(true)
      expect(p.faq.length).toBeGreaterThanOrEqual(3)
    }
  })

  it('las páginas comerciales llevan Organization, SoftwareApplication y FAQPage con datos válidos', () => {
    for (const r of RUTAS_PUBLICAS.filter((x) => !x.ruta.includes('terminos') && !x.ruta.includes('privacidad') && !x.ruta.includes('eliminacion') && x.ruta !== '/casos-de-uso')) {
      const tipos = r.jsonld.map((o) => (o as { '@type': string })['@type'])
      expect(tipos, r.ruta).toEqual(expect.arrayContaining(['Organization', 'SoftwareApplication', 'FAQPage']))
    }
    const faq = metaDeRuta('/whatsapp-ia')!.jsonld.find((o) => (o as { '@type': string })['@type'] === 'FAQPage') as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] }
    expect(faq.mainEntity.length).toBeGreaterThan(0)
    expect(faq.mainEntity.every((q) => q.name && q.acceptedAnswer.text)).toBe(true)
  })
})

describe('head, sitemap y robots', () => {
  it('headHtml trae canonical, Open Graph y JSON-LD parseable', () => {
    const h = headHtml(metaDeRuta('/instagram-ia')!)
    expect(h).toContain('<link rel="canonical" href="https://operativai.mx/instagram-ia" />')
    expect(h).toContain('property="og:title"')
    const bloques = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)]
    expect(bloques.length).toBeGreaterThanOrEqual(3)
    for (const b of bloques) expect(() => JSON.parse(b[1])).not.toThrow()
  })

  it('jsonSeguro no deja pasar </script>', () => {
    const s = jsonSeguro({ a: '</script><script>alert(1)</script>' })
    expect(s).not.toContain('</script>')
    expect(JSON.parse(s).a).toBe('</script><script>alert(1)</script>')
  })

  it('el sitemap lista todas las rutas públicas y ninguna privada', () => {
    const x = sitemapXml()
    expect((x.match(/<loc>/g) ?? []).length).toBe(RUTAS_PUBLICAS.length)
    expect(x).toContain('<loc>https://operativai.mx/</loc>')
    expect(x).toContain('<loc>https://operativai.mx/casos-de-uso/inmobiliarias</loc>')
    expect(x).not.toMatch(/\/portal|\/gerencia/)
  })

  it('robots permite lo público, bloquea lo privado y apunta al sitemap', () => {
    const r = robotsTxt()
    expect(r).toContain('Allow: /')
    for (const p of ['/portal', '/gerencia', '/api']) expect(r).toContain(`Disallow: ${p}`)
    expect(r).toContain('Sitemap: https://operativai.mx/sitemap.xml')
  })
})

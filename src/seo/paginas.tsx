import { Check } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import { CASOS, CASO_POR_SLUG } from './contenido/casos'
import { LISTA_PILARES, PILARES } from './contenido/pilares'
import { Bloque, CtaFinal, EnlacesRelacionados, FaqSeccion, Hero, Migas, Plantilla, type Enlace } from './componentes'
import type { Caso, Pilar } from './tipos'

const enlaceCaso = (c: Caso): Enlace => ({ ruta: c.ruta, titulo: c.industria, texto: c.metaDescripcion })
const enlacePilar = (p: Pilar): Enlace => ({ ruta: p.ruta, titulo: p.nombre, texto: p.metaDescripcion })

function ListaPuntos({ puntos }: { puntos: { t: string; d: string }[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {puntos.map((p) => (
        <li key={p.t} className="card p-5">
          <h3 className="font-semibold">{p.t}</h3>
          <p className="mt-1 text-sm text-ink-muted">{p.d}</p>
        </li>
      ))}
    </ul>
  )
}

/* ------------------------------------------------------- Página pilar */

export function PaginaPilar({ pilar }: { pilar: Pilar }) {
  const casos = pilar.casos.map((s) => CASO_POR_SLUG.get(s)).filter((c): c is Caso => !!c)
  const msg = `Hola, quiero agendar un diagnóstico de OperativAI para ${pilar.nombre.toLowerCase()}.`
  return (
    <Plantilla>
      <Migas items={[{ nombre: 'Inicio', ruta: '/' }, { nombre: pilar.nombre }]} />
      <Hero eyebrow={pilar.eyebrow} h1={pilar.h1} intro={pilar.intro} mensajeWa={msg} />
      <Bloque id="beneficios-t" titulo="Qué hace el agente por tu negocio" claro><ListaPuntos puntos={pilar.beneficios} /></Bloque>
      <Bloque id="pasos-t" titulo="Cómo empezar">
        <ol className="grid gap-4 sm:grid-cols-2">
          {pilar.pasos.map((p, i) => (
            <li key={p.t} className="card flex gap-4 p-5">
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-on-primary">{i + 1}</span>
              <div><h3 className="font-semibold">{p.t}</h3><p className="mt-1 text-sm text-ink-muted">{p.d}</p></div>
            </li>
          ))}
        </ol>
      </Bloque>
      <FaqSeccion faq={pilar.faq} />
      <EnlacesRelacionados id="casos-rel-t" titulo={`Cómo se usa ${pilar.nombre.toLowerCase()} por industria`} enlaces={casos.map(enlaceCaso)} />
      <EnlacesRelacionados id="canal-rel-t" titulo="Otros canales y recursos" enlaces={[enlacePilar(PILARES[pilar.hermano]), { ruta: '/casos-de-uso', titulo: 'Todos los casos de uso', texto: 'Ejemplos por industria de cómo atiende el agente.' }]} />
      <CtaFinal titulo="Pon a trabajar a tu agente de IA" mensajeWa={msg} />
    </Plantilla>
  )
}

/* ------------------------------------------------------ Página de caso */

export function PaginaCaso({ caso }: { caso: Caso }) {
  const msg = `Hola, quiero agendar un diagnóstico de OperativAI para mi negocio (${caso.industria.toLowerCase()}).`
  const otros = caso.relacionados.map((s) => CASO_POR_SLUG.get(s)).filter((c): c is Caso => !!c)
  return (
    <Plantilla>
      <Migas items={[{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Casos de uso', ruta: '/casos-de-uso' }, { nombre: caso.industria }]} />
      <Hero eyebrow={caso.industria.toUpperCase()} h1={caso.h1} intro={caso.intro} mensajeWa={msg} />
      <Bloque id="dolores-t" titulo="Lo que probablemente te pasa hoy" claro>
        <ul className="grid gap-3">
          {caso.dolores.map((d) => (
            <li key={d} className="flex gap-3 text-ink-muted"><Check size={20} weight="bold" className="mt-0.5 shrink-0 text-primary" aria-hidden />{d}</li>
          ))}
        </ul>
      </Bloque>
      <Bloque id="hace-t" titulo={`Qué hace el agente en ${caso.industria.toLowerCase()}`}><ListaPuntos puntos={caso.hace} /></Bloque>
      <FaqSeccion faq={caso.faq} />
      <EnlacesRelacionados
        id="canales-rel-t"
        titulo="Canales en los que atiende"
        enlaces={caso.canales.map((s) => enlacePilar(PILARES[s]))}
      />
      <EnlacesRelacionados id="casos-rel-t" titulo="Otros casos de uso" enlaces={otros.map(enlaceCaso)} />
      <CtaFinal titulo={`Un agente de IA para tu negocio: ${caso.industria.toLowerCase()}`} mensajeWa={msg} />
    </Plantilla>
  )
}

/* --------------------------------------------------- Hub /casos-de-uso */

export function HubCasos() {
  const msg = 'Hola, quiero agendar un diagnóstico de OperativAI.'
  return (
    <Plantilla>
      <Migas items={[{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Casos de uso' }]} />
      <Hero
        eyebrow="CASOS DE USO"
        h1="Cómo atiende un agente de IA a tu tipo de negocio"
        intro="Cada industria tiene sus propias preguntas, horarios y formas de vender. Elige la tuya para ver qué resuelve el agente y qué se queda en manos de tu equipo."
        mensajeWa={msg}
      />
      <EnlacesRelacionados id="industrias-t" titulo="Por industria" enlaces={CASOS.map(enlaceCaso)} />
      <EnlacesRelacionados id="canales-t" titulo="Por canal" enlaces={LISTA_PILARES.map(enlacePilar)} />
      <CtaFinal titulo="¿Tu industria no está en la lista?" mensajeWa={msg} />
    </Plantilla>
  )
}

/* ------------------------------------------------ Sección en la landing */

/** Enlaces internos desde la página principal hacia pilares y casos. */
export function SeccionSoluciones() {
  return (
    <section id="soluciones" aria-labelledby="soluciones-t" className="scroll-mt-20 border-y border-line bg-surface py-20 md:py-28">
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="soluciones-t" className="text-3xl font-bold sm:text-4xl">Explora por canal y por industria</h2>
          <p className="mt-4 text-lg text-ink-muted">Mira cómo funciona el agente en el canal que más usas y en negocios como el tuyo.</p>
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...LISTA_PILARES.map(enlacePilar), ...CASOS.slice(0, 2).map((c) => ({ ...enlaceCaso(c), titulo: `IA para ${c.industria.toLowerCase()}` }))].map((e) => (
            <li key={e.ruta}><Link to={e.ruta} className="card block h-full p-5 transition hover:border-primary/40 hover:bg-primary-soft/40"><span className="font-semibold">{e.titulo}</span><span className="mt-1 block text-sm text-ink-muted">{e.texto}</span></Link></li>
          ))}
        </ul>
        <p className="mt-8 text-center"><Link to="/casos-de-uso" className="font-semibold text-primary hover:underline">Ver todos los casos de uso</Link></p>
      </div>
    </section>
  )
}

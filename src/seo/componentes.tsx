import { ArrowRight, CaretRight, WhatsappLogo } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Footer } from '../landing/Secciones'
import { Navbar } from '../landing/Navbar'
import { waLink } from '../lib/contenido'
import type { Faq } from './tipos'

/** Marco común de las páginas SEO: navbar, contenido principal y footer. */
export function Plantilla({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">
        Saltar al contenido
      </a>
      <Navbar />
      <main id="contenido">{children}</main>
      <Footer />
    </>
  )
}

export function Migas({ items }: { items: { nombre: string; ruta?: string }[] }) {
  return (
    <nav aria-label="Ruta de navegación" className="container-page pt-6 text-sm text-ink-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((m, i) => (
          <li key={m.nombre} className="flex items-center gap-1">
            {i > 0 && <CaretRight size={12} aria-hidden />}
            {m.ruta ? <Link to={m.ruta} className="hover:text-ink hover:underline">{m.nombre}</Link> : <span aria-current="page" className="text-ink">{m.nombre}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function Hero({ eyebrow, h1, intro, mensajeWa }: { eyebrow: string; h1: string; intro: string; mensajeWa: string }) {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-40 h-[420px] bg-[radial-gradient(60%_60%_at_70%_30%,rgba(0,71,167,0.14),transparent_70%)]" />
      <div className="container-page relative max-w-4xl py-12 md:py-20">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-4 text-3xl font-bold text-ink sm:text-4xl lg:text-5xl">{h1}</h1>
        <p className="mt-6 max-w-2xl text-lg text-ink-muted">{intro}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to="/portal/registro" className="btn-primary h-12 px-6 text-base">Crear mi cuenta <ArrowRight size={18} weight="bold" aria-hidden /></Link>
          <a href={waLink(mensajeWa)} target="_blank" rel="noopener" className="btn-ghost h-12 px-6 text-base">
            <WhatsappLogo size={20} weight="fill" aria-hidden /> Agendar diagnóstico gratis
          </a>
        </div>
      </div>
    </section>
  )
}

export function Bloque({ id, titulo, children, claro = false }: { id: string; titulo: string; children: ReactNode; claro?: boolean }) {
  return (
    <section aria-labelledby={id} className={`py-14 md:py-20 ${claro ? 'border-y border-line bg-surface' : ''}`}>
      <div className="container-page max-w-4xl">
        <h2 id={id} className="text-2xl font-bold sm:text-3xl">{titulo}</h2>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  )
}

export function FaqSeccion({ faq, id = 'faq-t' }: { faq: Faq[]; id?: string }) {
  return (
    <Bloque id={id} titulo="Preguntas frecuentes">
      <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
        {faq.map((f) => (
          <details key={f.q} className="group px-6 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold">
              <h3 className="text-base font-semibold">{f.q}</h3>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-primary transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <p className="pb-5 text-ink-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </Bloque>
  )
}

export interface Enlace { ruta: string; titulo: string; texto: string }

export function EnlacesRelacionados({ titulo, id, enlaces }: { titulo: string; id: string; enlaces: Enlace[] }) {
  return (
    <Bloque id={id} titulo={titulo} claro>
      <ul className="grid gap-4 sm:grid-cols-2">
        {enlaces.map((e) => (
          <li key={e.ruta}>
            <Link to={e.ruta} className="card group block h-full p-5 transition hover:border-primary/40 hover:bg-primary-soft/40">
              <span className="flex items-center justify-between gap-2 font-semibold">
                {e.titulo}
                <ArrowRight size={16} className="shrink-0 text-primary transition group-hover:translate-x-0.5" aria-hidden />
              </span>
              <span className="mt-1 block text-sm text-ink-muted">{e.texto}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Bloque>
  )
}

export function CtaFinal({ titulo, mensajeWa }: { titulo: string; mensajeWa: string }) {
  return (
    <section aria-label="Siguiente paso" className="pb-20">
      <div className="container-page max-w-4xl">
        <div className="rounded-3xl bg-ink p-8 text-center text-white md:p-12">
          <h2 className="text-2xl font-bold sm:text-3xl">{titulo}</h2>
          <p className="mt-3 text-white/75">En el diagnóstico revisamos cómo atiendes hoy y qué debería resolver tu agente. Sin costo y sin compromiso.</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <a href={waLink(mensajeWa)} target="_blank" rel="noopener" className="btn-primary h-12 px-6 text-base">
              <WhatsappLogo size={20} weight="fill" aria-hidden /> Agendar por WhatsApp
            </a>
            <Link to="/portal/registro" className="btn h-12 border border-white/30 px-6 text-base text-white hover:bg-white/10">Crear mi cuenta</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

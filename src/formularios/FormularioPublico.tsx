import { useEffect, useState, type FormEvent } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Spinner } from '../components'
import { erroresRespuesta } from '../lib/formularios'
import type { CampoFormulario, FormularioPublico as Vista } from '../lib/tipos'

const BASE = `${(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')}/api`

/** Página pública `/f/:slug` (sin sesión). El token `?t=` viene del WhatsApp y vale una sola vez. */
export default function FormularioPublico() {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const token = params.get('t')
  const [vista, setVista] = useState<Vista | null>(null)
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'no_existe' | 'error' | 'enviado'>('cargando')
  const [datos, setDatos] = useState<Record<string, unknown>>({})
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [general, setGeneral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [final, setFinal] = useState<string | null>(null)

  useEffect(() => {
    // Este enlace es para una persona concreta: que el navegador no lo indexe ni lo guarde en cachés compartidas.
    const meta = document.createElement('meta'); meta.name = 'robots'; meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => { document.head.removeChild(meta) }
  }, [])

  useEffect(() => {
    const ctrl = new AbortController()
    fetch(`${BASE}/f/${encodeURIComponent(slug)}${token ? `?t=${encodeURIComponent(token)}` : ''}`, { signal: ctrl.signal })
      .then(async (r) => {
        if (r.status === 404) { setEstado('no_existe'); return }
        if (!r.ok) { setEstado('error'); return }
        setVista(await r.json() as Vista); setEstado('listo')
      })
      .catch((e) => { if ((e as Error).name !== 'AbortError') setEstado('error') })
    return () => ctrl.abort()
  }, [slug, token])

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!vista) return
    const locales = erroresRespuesta(vista.campos, datos)
    setErrores(locales); setGeneral(null)
    if (Object.keys(locales).length) return
    setEnviando(true)
    try {
      const r = await fetch(`${BASE}/f/${encodeURIComponent(slug)}/responder`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ datos, token }),
      })
      if (r.status === 201) { const j = await r.json() as { mensaje_final: string | null }; setFinal(j.mensaje_final); setEstado('enviado'); return }
      const j = await r.json().catch(() => null) as { detail?: { errores?: Record<string, string> } | string } | null
      if (r.status === 422 && typeof j?.detail === 'object' && j.detail?.errores) { setErrores(j.detail.errores); setGeneral(j.detail.errores._ ?? null) }
      else if (r.status === 409) setGeneral('Este enlace ya se usó para responder.')
      else if (r.status === 429) setGeneral('Demasiados intentos. Espera un momento y vuelve a intentar.')
      else if (r.status === 404) setEstado('no_existe')
      else setGeneral('No se pudo enviar. Intenta de nuevo.')
    } catch { setGeneral('No se pudo enviar. Revisa tu conexión.') } finally { setEnviando(false) }
  }

  const poner = (id: string, v: unknown) => setDatos((d) => ({ ...d, [id]: v }))

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 py-8">
      {estado === 'cargando' && <div className="grid min-h-[40vh] place-items-center"><Spinner /></div>}
      {estado === 'no_existe' && <Mensaje titulo="Este formulario no está disponible" texto="El enlace no es válido o el formulario ya se cerró." />}
      {estado === 'error' && <Mensaje titulo="No pudimos cargar el formulario" texto="Intenta de nuevo en unos minutos." />}
      {estado === 'enviado' && <Mensaje titulo="¡Listo!" texto={final || 'Recibimos tus respuestas. Gracias.'} />}
      {estado === 'listo' && vista && (vista.ya_respondido
        ? <Mensaje titulo="Ya respondiste este formulario" texto="Gracias, tus respuestas ya fueron recibidas." />
        : (
          <form onSubmit={(e) => void enviar(e)} noValidate className="card space-y-5 p-5 sm:p-6">
            <header>
              <h1 className="text-xl font-bold">{vista.titulo}</h1>
              {vista.descripcion && <p className="mt-1 whitespace-pre-line text-sm text-ink-muted">{vista.descripcion}</p>}
            </header>
            {vista.campos.map((c) => <Campo key={c.id} campo={c} valor={datos[c.id]} error={errores[c.id]} onCambio={(v) => poner(c.id, v)} />)}
            {general && <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{general}</p>}
            <button type="submit" className="btn-primary w-full" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar'}</button>
          </form>
        ))}
    </main>
  )
}

function Mensaje({ titulo, texto }: { titulo: string; texto: string }) {
  return <div className="card p-6 text-center"><h1 className="text-lg font-bold">{titulo}</h1><p className="mt-2 whitespace-pre-line text-sm text-ink-muted">{texto}</p></div>
}

function Campo({ campo: c, valor, error, onCambio }: { campo: CampoFormulario; valor: unknown; error?: string; onCambio: (v: unknown) => void }) {
  const id = `f-${c.id}`
  const texto = typeof valor === 'string' ? valor : ''
  const etiqueta = <span className="text-sm font-medium">{c.etiqueta}{c.obligatorio && <span className="text-danger"> *</span>}</span>
  let control
  switch (c.tipo) {
    case 'parrafo': control = <textarea id={id} className="field mt-1" rows={4} value={texto} onChange={(e) => onCambio(e.target.value)} />; break
    case 'opcion': control = (
      <select id={id} className="field mt-1" value={texto} onChange={(e) => onCambio(e.target.value)}>
        <option value="">Elige una opción</option>{(c.opciones ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
      </select>); break
    case 'multiple': control = (
      <div className="mt-1 space-y-1">{(c.opciones ?? []).map((o) => {
        const sel = Array.isArray(valor) ? (valor as string[]) : []
        return <label key={o} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={sel.includes(o)} onChange={(e) => onCambio(e.target.checked ? [...sel, o] : sel.filter((x) => x !== o))} />{o}</label>
      })}</div>); break
    case 'si_no': control = (
      <div className="mt-1 flex gap-4 text-sm">{[['si', 'Sí'], ['no', 'No']].map(([v, t]) => (
        <label key={v} className="flex items-center gap-1"><input type="radio" name={id} checked={valor === v} onChange={() => onCambio(v)} />{t}</label>
      ))}</div>); break
    default: {
      const tipo = { numero: 'text', email: 'email', telefono: 'tel', fecha: 'date', texto: 'text' }[c.tipo]
      control = <input id={id} type={tipo} inputMode={c.tipo === 'numero' ? 'decimal' : undefined} className="field mt-1" value={texto} onChange={(e) => onCambio(e.target.value)} />
    }
  }
  return (
    <div>
      {c.tipo === 'multiple' || c.tipo === 'si_no' ? <div>{etiqueta}{control}</div> : <label htmlFor={id} className="block">{etiqueta}{control}</label>}
      {c.ayuda && <p className="mt-1 text-xs text-ink-muted">{c.ayuda}</p>}
      {error && <p role="alert" className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  )
}

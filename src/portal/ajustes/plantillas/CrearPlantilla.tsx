import { Plus, Trash } from '@phosphor-icons/react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { api, ApiError } from '../../../lib/api'
import {
  CATEGORIAS_CREABLES, conCuenta, cuantasVariables, DETALLE_CATEGORIA, errorBorrador, ETIQUETA_CATEGORIA, IDIOMAS,
  MAX_BOTONES, MAX_CUERPO, MAX_HEADER, MAX_PIE, MAX_TEXTO_BOTON, nombreIdioma, normalizarNombre, partesDeBorrador,
} from '../../../lib/plantillas'
import type { BotonPlantillaIn, PlantillaCrearIn, PlantillaTenant } from '../../../lib/tipos'
import { Aviso, Dialogo } from '../../ui'
import { VistaPrevia } from './VistaPrevia'

const VACIO: PlantillaCrearIn = {
  nombre: '', idioma: 'es_MX', categoria: 'UTILITY', encabezado: '', ejemplo_encabezado: '', cuerpo: '', ejemplos_cuerpo: [], pie: '', botones: [],
}

const TIPOS_BOTON: { id: BotonPlantillaIn['tipo']; nombre: string }[] = [
  { id: 'QUICK_REPLY', nombre: 'Respuesta rápida' },
  { id: 'URL', nombre: 'Abrir enlace' },
  { id: 'PHONE_NUMBER', nombre: 'Llamar' },
]

/** Ajusta la lista de ejemplos a la cantidad de variables, sin perder lo ya escrito. */
const ajustar = (valores: string[], n: number) => Array.from({ length: n }, (_, i) => valores[i] ?? '')

function Campo({ id, etiqueta, hint, largo, max, children }: { id: string; etiqueta: string; hint?: string; largo?: number; max?: number; children: ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="field-label">{etiqueta}{hint && <span className="ml-1.5 font-normal text-ink-muted">· {hint}</span>}</label>
        {max !== undefined && <span className={`text-xs ${largo !== undefined && largo > max ? 'text-danger' : 'text-ink-muted'}`}>{largo ?? 0}/{max}</span>}
      </div>
      {children}
    </div>
  )
}

/** Formulario para pedirle a Meta una plantilla nueva. Solo owner/superadmin (lo abre Plantillas). */
export function CrearPlantilla({ abierto, onCerrar, onCreada, existentes, cuenta, nombreCuenta }: {
  abierto: boolean
  /** Cuenta de WhatsApp Business donde se crea (null = la única del negocio). */
  cuenta: string | null
  /** Sus números, para decirlo en el formulario cuando hay varias cuentas. */
  nombreCuenta?: string | null
  onCerrar: () => void
  onCreada: (p: PlantillaTenant) => void
  existentes: PlantillaTenant[]
}) {
  const [b, setB] = useState<PlantillaCrearIn>(VACIO)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [intentado, setIntentado] = useState(false)

  useEffect(() => { if (abierto) { setB(VACIO); setError(null); setIntentado(false) } }, [abierto])

  const cambiar = (cambio: Partial<PlantillaCrearIn>) => setB((x) => {
    const y = { ...x, ...cambio }
    y.ejemplos_cuerpo = ajustar(y.ejemplos_cuerpo, cuantasVariables(y.cuerpo))
    return y
  })
  const cambiarBoton = (i: number, cambio: Partial<BotonPlantillaIn>) =>
    setB((x) => ({ ...x, botones: x.botones.map((bt, j) => (j === i ? { ...bt, ...cambio } : bt)) }))

  const problema = errorBorrador(b)
  const pideEjemploEncabezado = cuantasVariables(b.encabezado) > 0
  // Mismo nombre en otro idioma: el backend lo admite, pero el detalle y el borrado van solo por nombre.
  const homonima = existentes.find((p) => p.nombre === b.nombre && b.nombre !== '')

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setIntentado(true)
    if (problema || enviando) return
    setEnviando(true); setError(null)
    const cuerpo: PlantillaCrearIn = {
      ...b,
      encabezado: b.encabezado?.trim() || null,
      ejemplo_encabezado: pideEjemploEncabezado ? b.ejemplo_encabezado?.trim() || null : null,
      pie: b.pie?.trim() || null,
      botones: b.botones.map((x) => ({ tipo: x.tipo, texto: x.texto.trim(), ...(x.tipo === 'URL' ? { url: x.url?.trim() } : {}), ...(x.tipo === 'PHONE_NUMBER' ? { telefono: x.telefono?.trim() } : {}) })),
    }
    try { onCreada(await api<PlantillaTenant>(conCuenta('/plantillas-whatsapp', cuenta), { method: 'POST', body: cuerpo })) }
    // 422: lo rechazó la validación o Meta (con su motivo); 409: ya existe con ese idioma.
    catch (err) { setError(err instanceof ApiError ? err.message : 'No se pudo crear la plantilla.') }
    finally { setEnviando(false) }
  }

  return (
    <Dialogo abierto={abierto} titulo="Nueva plantilla" onCerrar={onCerrar} ocupado={enviando} ancho="max-w-4xl">
      <p className="mt-1 text-sm text-ink-muted">Meta la revisa antes de que puedas usarla: suele tardar minutos, a veces hasta 24 h.</p>
      {nombreCuenta && <p className="mt-1 text-sm">Se crea en la cuenta de <span className="font-semibold">{nombreCuenta}</span>: la podrán usar todos sus números.</p>}
      <form onSubmit={enviar} className="mt-4 grid gap-6 md:grid-cols-[minmax(0,1fr)_18rem]" noValidate>
        <div className="space-y-4">
          <Campo id="pl-nombre" etiqueta="Nombre" hint="interno, no lo ve el cliente">
            <input id="pl-nombre" className="field" value={b.nombre} maxLength={512} autoComplete="off" placeholder="pedido_listo"
              onChange={(e) => cambiar({ nombre: normalizarNombre(e.target.value) })} />
            {homonima && <p className="mt-1 text-xs text-ink-muted">Ya tienes «{homonima.nombre}» en {nombreIdioma(homonima.idioma)}. Usa otro nombre para no confundirlas.</p>}
          </Campo>

          <div className="grid gap-4 sm:grid-cols-2">
            <Campo id="pl-idioma" etiqueta="Idioma">
              <select id="pl-idioma" className="field" value={b.idioma} onChange={(e) => cambiar({ idioma: e.target.value })}>
                {IDIOMAS.map((i) => <option key={i.codigo} value={i.codigo}>{i.nombre}</option>)}
              </select>
            </Campo>
            <Campo id="pl-categoria" etiqueta="Tipo">
              <select id="pl-categoria" className="field" value={b.categoria} onChange={(e) => cambiar({ categoria: e.target.value as PlantillaCrearIn['categoria'] })}>
                {CATEGORIAS_CREABLES.map((c) => <option key={c} value={c}>{ETIQUETA_CATEGORIA[c]}</option>)}
              </select>
              <p className="mt-1 text-xs text-ink-muted">{DETALLE_CATEGORIA[b.categoria]}</p>
            </Campo>
          </div>

          <Campo id="pl-encabezado" etiqueta="Encabezado" hint="opcional, admite {{1}}" largo={b.encabezado?.length} max={MAX_HEADER}>
            <input id="pl-encabezado" className="field" value={b.encabezado ?? ''} onChange={(e) => cambiar({ encabezado: e.target.value })} />
          </Campo>
          {pideEjemploEncabezado && (
            <Campo id="pl-ej-enc" etiqueta="Ejemplo para {{1}} del encabezado" hint="Meta lo pide para revisarla">
              <input id="pl-ej-enc" className="field" value={b.ejemplo_encabezado ?? ''} maxLength={200} onChange={(e) => cambiar({ ejemplo_encabezado: e.target.value })} />
            </Campo>
          )}

          <Campo id="pl-cuerpo" etiqueta="Mensaje" hint="usa {{1}}, {{2}}… para lo que cambia en cada envío" largo={b.cuerpo.length} max={MAX_CUERPO}>
            <textarea id="pl-cuerpo" className="field min-h-28 py-2.5" value={b.cuerpo} placeholder="Hola {{1}}, tu pedido {{2}} ya está listo para recoger."
              onChange={(e) => cambiar({ cuerpo: e.target.value })} />
          </Campo>
          {b.ejemplos_cuerpo.length > 0 && (
            <fieldset className="space-y-2 rounded-xl border border-line p-3">
              <legend className="px-1 text-sm font-medium">Ejemplos de cada variable <span className="font-normal text-ink-muted">· Meta los pide para revisarla</span></legend>
              {b.ejemplos_cuerpo.map((v, i) => (
                <label key={i} className="flex items-center gap-2 text-sm">
                  <span className="w-10 shrink-0 font-mono text-ink-muted">{`{{${i + 1}}}`}</span>
                  <input className="field" value={v} maxLength={200} aria-label={`Ejemplo para {{${i + 1}}}`}
                    onChange={(e) => setB((x) => ({ ...x, ejemplos_cuerpo: x.ejemplos_cuerpo.map((y, j) => (j === i ? e.target.value : y)) }))} />
                </label>
              ))}
            </fieldset>
          )}

          <Campo id="pl-pie" etiqueta="Pie" hint="opcional, sin variables" largo={b.pie?.length} max={MAX_PIE}>
            <input id="pl-pie" className="field" value={b.pie ?? ''} onChange={(e) => cambiar({ pie: e.target.value })} />
          </Campo>

          <fieldset className="space-y-2">
            <legend className="field-label">Botones <span className="font-normal text-ink-muted">· opcional, hasta {MAX_BOTONES}</span></legend>
            {b.botones.map((bt, i) => (
              <div key={i} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
                <select className="field" aria-label={`Tipo del botón ${i + 1}`} value={bt.tipo} onChange={(e) => cambiarBoton(i, { tipo: e.target.value as BotonPlantillaIn['tipo'] })}>
                  {TIPOS_BOTON.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                </select>
                <input className="field" aria-label={`Texto del botón ${i + 1}`} placeholder="Texto del botón" maxLength={MAX_TEXTO_BOTON} value={bt.texto} onChange={(e) => cambiarBoton(i, { texto: e.target.value })} />
                <button type="button" className="btn-ghost size-11 px-0" aria-label={`Quitar botón ${i + 1}`} onClick={() => setB((x) => ({ ...x, botones: x.botones.filter((_, j) => j !== i) }))}><Trash size={16} aria-hidden /></button>
                {bt.tipo === 'URL' && <input className="field sm:col-span-3" aria-label={`Enlace del botón ${i + 1}`} placeholder="https://tu-sitio.com" value={bt.url ?? ''} onChange={(e) => cambiarBoton(i, { url: e.target.value })} />}
                {bt.tipo === 'PHONE_NUMBER' && <input className="field sm:col-span-3" aria-label={`Teléfono del botón ${i + 1}`} placeholder="+593999999999" inputMode="tel" value={bt.telefono ?? ''} onChange={(e) => cambiarBoton(i, { telefono: e.target.value })} />}
              </div>
            ))}
            {b.botones.length < MAX_BOTONES && (
              <button type="button" className="btn-ghost min-h-9 px-3 text-sm" onClick={() => setB((x) => ({ ...x, botones: [...x.botones, { tipo: 'QUICK_REPLY', texto: '' }] }))}>
                <Plus size={14} aria-hidden /> Agregar botón
              </button>
            )}
          </fieldset>
        </div>

        <div className="space-y-4 md:sticky md:top-4 md:self-start">
          <VistaPrevia partes={partesDeBorrador(b)} etiqueta="Así la verá el cliente" />
          {error && <Aviso tipo="error">{error}</Aviso>}
          {intentado && problema && !error && <Aviso tipo="error">{problema}</Aviso>}
          <div className="flex flex-col gap-2">
            <button type="submit" className="btn-primary" disabled={enviando || (intentado && !!problema)}>{enviando ? 'Enviando a Meta…' : 'Enviar a revisión'}</button>
            <button type="button" className="btn-ghost" onClick={onCerrar} disabled={enviando}>Cancelar</button>
          </div>
        </div>
      </form>
    </Dialogo>
  )
}

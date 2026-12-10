import { FilePdf, Image as ImagenIcono, Trash, UploadSimple } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Spinner } from '../../../components'
import { api, ApiError } from '../../../lib/api'
import { useAuth } from '../../../lib/auth'
import { abrirPdf, FUENTES, LOGO_MAX_PX, LogoInvalido, PLANTILLA_POR_DEFECTO, prepararLogo } from '../../../lib/cotizacion'
import { esGerencia } from '../../../lib/roles'
import type { PlantillaCotizacion as PlantillaT, PlantillaCotizacionDatos } from '../../../lib/tipos'
import { useApi } from '../../../lib/useApi'
import { Aviso } from '../../ui'
import { VistaCotizacion } from './VistaCotizacion'

const RE_COLOR = /^#[0-9A-Fa-f]{6}$/
const RE_PREFIJO = /^[A-Za-z0-9-]{1,10}$/

const mensaje = (e: unknown, por: string) => (e instanceof ApiError || e instanceof LogoInvalido ? e.message : por)

function Campo({ id, etiqueta, hint, children }: { id: string; etiqueta: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">{etiqueta}{hint && <span className="ml-1.5 font-normal text-ink-muted">· {hint}</span>}</label>
      {children}
    </div>
  )
}

/** Logo del negocio como URL de objeto (la API pide token). Cambia con `version`. */
function useLogo(version: string | null | undefined, hay: boolean): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!hay || !version) { setUrl(null); return }
    let creada: string | null = null
    let cancelado = false
    api<Blob>('/cotizaciones/plantilla/logo', { blob: true })
      .then((b) => { if (cancelado) return; creada = URL.createObjectURL(b); setUrl(creada) })
      .catch(() => { if (!cancelado) setUrl(null) })
    return () => { cancelado = true; if (creada) URL.revokeObjectURL(creada) }
  }, [version, hay])
  return url
}

/**
 * «PDF maker» del negocio: logo, colores, fuente, datos fiscales y condiciones de la cotización que mandan su equipo
 * y su agente. Se editan valores, no HTML. A la derecha, una vista previa en vivo; «Ver PDF real» pide al servidor
 * el PDF con los valores del formulario sin guardarlos. Member lo ve; solo owner/superadmin lo cambian.
 */
export function PlantillaCotizacion() {
  const { usuario } = useAuth()
  const puede = esGerencia(usuario)
  const carga = useApi<PlantillaT>('/cotizaciones/plantilla')
  const guardada = carga.datos
  const [p, setP] = useState<PlantillaCotizacionDatos>(PLANTILLA_POR_DEFECTO)
  const [guardando, setGuardando] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [abriendo, setAbriendo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const entradaLogo = useRef<HTMLInputElement>(null)
  const logoUrl = useLogo(guardada?.logo_version, !!guardada?.tiene_logo)

  useEffect(() => {
    if (!guardada) return
    const { tiene_logo: _a, logo_version: _b, actualizado_en: _c, ...valores } = guardada
    setP({ ...valores, tasa_iva: String(Number(valores.tasa_iva)) })
  }, [guardada])

  const cambiar = <K extends keyof PlantillaCotizacionDatos>(k: K, v: PlantillaCotizacionDatos[K]) => { setP((x) => ({ ...x, [k]: v })); setAviso(null) }

  const tasa = Number(p.tasa_iva)
  const errores = [
    !RE_COLOR.test(p.color_primario) || !RE_COLOR.test(p.color_secundario) ? 'Los colores deben ir como #RRGGBB.' : null,
    !RE_PREFIJO.test(p.prefijo_folio) ? 'El prefijo del folio admite de 1 a 10 letras, números o guiones.' : null,
    !Number.isFinite(tasa) || tasa < 0 || tasa > 100 ? 'La tasa de IVA debe estar entre 0 y 100.' : null,
    !(p.vigencia_dias >= 1 && p.vigencia_dias <= 365) ? 'La vigencia debe estar entre 1 y 365 días.' : null,
  ].filter(Boolean) as string[]

  const cuerpo = () => ({ ...p, tasa_iva: tasa, prefijo_folio: p.prefijo_folio.toUpperCase() })

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    if (errores.length) return
    setGuardando(true); setError(null); setAviso(null)
    try { await api('/cotizaciones/plantilla', { method: 'PUT', body: cuerpo() }); carga.recargar(true); setAviso('Plantilla guardada. Las próximas cotizaciones saldrán con este diseño.') }
    catch (err) { setError(mensaje(err, 'No se pudo guardar la plantilla.')) }
    finally { setGuardando(false) }
  }

  const verPdf = async () => {
    if (errores.length) return
    setAbriendo(true); setError(null)
    try { await abrirPdf(api<Blob>('/cotizaciones/plantilla/vista-previa', { method: 'POST', body: cuerpo(), blob: true })) }
    catch (err) { setError(mensaje(err, 'No se pudo generar la vista previa.')) }
    finally { setAbriendo(false) }
  }

  const subirLogo = async (archivo: File | undefined) => {
    if (!archivo) return
    setSubiendo(true); setError(null); setAviso(null)
    try {
      const listo = await prepararLogo(archivo)
      const datos = new FormData(); datos.append('archivo', listo)
      await api('/cotizaciones/plantilla/logo', { method: 'PUT', body: datos })
      carga.recargar(true); setAviso('Logo actualizado.')
    } catch (err) { setError(mensaje(err, 'No se pudo subir el logo.')) }
    finally { setSubiendo(false); if (entradaLogo.current) entradaLogo.current.value = '' }
  }

  const quitarLogo = async () => {
    setSubiendo(true); setError(null); setAviso(null)
    try { await api('/cotizaciones/plantilla/logo', { method: 'DELETE' }); carga.recargar(true) }
    catch (err) { setError(mensaje(err, 'No se pudo quitar el logo.')) }
    finally { setSubiendo(false) }
  }

  if (!guardada && carga.cargando) return <div className="p-10 text-center"><Spinner /></div>
  if (carga.error && !guardada) return <Aviso tipo="error">{carga.error.message}</Aviso>

  const texto = (k: 'razon_social' | 'rfc' | 'direccion' | 'telefono' | 'correo' | 'sitio_web', etiqueta: string, max: number, hint?: string) => (
    <Campo id={`cot-${k}`} etiqueta={etiqueta} hint={hint}>
      <input id={`cot-${k}`} className="field" value={p[k]} maxLength={max} disabled={!puede} onChange={(e) => cambiar(k, e.target.value)} />
    </Campo>
  )

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form onSubmit={guardar} className="space-y-4" aria-label="Plantilla de cotización">
        <div>
          <h2 className="text-lg font-semibold">Cotización en PDF</h2>
          <p className="text-sm text-ink-muted">Así se ven las cotizaciones que manda tu equipo desde la Bandeja y tu agente por WhatsApp.</p>
        </div>
        {!puede && <Aviso tipo="info">Solo el dueño del negocio puede cambiar la plantilla.</Aviso>}
        {error && <Aviso tipo="error">{error}</Aviso>}
        {aviso && <Aviso tipo="ok">{aviso}</Aviso>}

        <section className="card space-y-3 p-4" aria-labelledby="cot-marca">
          <h3 id="cot-marca" className="font-semibold">Marca</h3>
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid h-16 w-32 place-items-center overflow-hidden rounded-xl border border-line bg-white">
              {logoUrl ? <img src={logoUrl} alt="Logo del negocio" className="max-h-14 max-w-28 object-contain" /> : <ImagenIcono size={24} className="text-gray-400" aria-hidden />}
            </span>
            {puede && (
              <div className="flex flex-wrap gap-2">
                <input ref={entradaLogo} type="file" accept="image/png,image/jpeg" className="sr-only" aria-label="Elegir logo" disabled={subiendo} onChange={(e) => void subirLogo(e.target.files?.[0])} />
                <button type="button" className="btn-ghost" disabled={subiendo} onClick={() => entradaLogo.current?.click()}><UploadSimple size={16} aria-hidden /> {subiendo ? 'Subiendo…' : guardada?.tiene_logo ? 'Cambiar logo' : 'Subir logo'}</button>
                {guardada?.tiene_logo && <button type="button" className="btn-ghost hover:text-danger" disabled={subiendo} onClick={quitarLogo}><Trash size={16} aria-hidden /> Quitar</button>}
              </div>
            )}
          </div>
          <p className="text-xs text-ink-muted">PNG (mejor con fondo transparente) o JPG, hasta 1 MB. Se ajusta solo a {LOGO_MAX_PX} px.</p>

          <fieldset disabled={!puede} className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">Diseño y colores</legend>
            <Campo id="cot-diseno" etiqueta="Diseño">
              <select id="cot-diseno" className="field" value={p.diseno} onChange={(e) => cambiar('diseno', e.target.value as PlantillaCotizacionDatos['diseno'])}>
                <option value="clasico">Clásico (línea de color)</option>
                <option value="moderno">Moderno (encabezado de color)</option>
              </select>
            </Campo>
            <Campo id="cot-fuente" etiqueta="Tipografía">
              <select id="cot-fuente" className="field" value={p.fuente} onChange={(e) => cambiar('fuente', e.target.value as PlantillaCotizacionDatos['fuente'])}>
                {FUENTES.map((f) => <option key={f.id} value={f.id}>{f.nombre}</option>)}
              </select>
            </Campo>
            {(['color_primario', 'color_secundario'] as const).map((k) => (
              <Campo key={k} id={`cot-${k}`} etiqueta={k === 'color_primario' ? 'Color principal' : 'Color de acento'}>
                <div className="flex gap-2">
                  <input type="color" aria-label={`${k === 'color_primario' ? 'Color principal' : 'Color de acento'} (selector)`} className="h-11 w-14 cursor-pointer rounded-xl border border-line bg-surface p-1"
                    value={RE_COLOR.test(p[k]) ? p[k] : '#000000'} onChange={(e) => cambiar(k, e.target.value.toUpperCase())} />
                  <input id={`cot-${k}`} className="field font-mono" value={p[k]} maxLength={7} onChange={(e) => cambiar(k, e.target.value)} />
                </div>
              </Campo>
            ))}
          </fieldset>
        </section>

        <fieldset disabled={!puede} className="card space-y-3 p-4">
          <legend className="sr-only">Datos del negocio</legend>
          <h3 className="font-semibold">Datos del negocio</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {texto('razon_social', 'Nombre en la cotización', 150, 'vacío = nombre del negocio')}
            {texto('rfc', 'RFC', 20)}
            {texto('telefono', 'Teléfono', 40)}
            {texto('correo', 'Correo', 150)}
            {texto('sitio_web', 'Sitio web', 150)}
          </div>
          {texto('direccion', 'Dirección', 300)}
        </fieldset>

        <fieldset disabled={!puede} className="card space-y-3 p-4">
          <legend className="sr-only">Precios y condiciones</legend>
          <h3 className="font-semibold">Precios y condiciones</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo id="cot-iva" etiqueta="IVA">
              <select id="cot-iva" className="field" value={p.iva_modo} onChange={(e) => cambiar('iva_modo', e.target.value as PlantillaCotizacionDatos['iva_modo'])}>
                <option value="agregar">Mis precios no incluyen IVA (se suma)</option>
                <option value="incluido">Mis precios ya incluyen IVA (se desglosa)</option>
                <option value="sin_iva">No mostrar IVA</option>
              </select>
            </Campo>
            <Campo id="cot-tasa" etiqueta="Tasa de IVA" hint="%">
              <input id="cot-tasa" className="field" inputMode="decimal" value={p.tasa_iva} disabled={!puede || p.iva_modo === 'sin_iva'} onChange={(e) => cambiar('tasa_iva', e.target.value)} />
            </Campo>
            <Campo id="cot-moneda" etiqueta="Moneda">
              <select id="cot-moneda" className="field" value={p.moneda} onChange={(e) => cambiar('moneda', e.target.value as 'MXN' | 'USD')}>
                <option value="MXN">Pesos mexicanos (MXN)</option>
                <option value="USD">Dólares (USD)</option>
              </select>
            </Campo>
            <Campo id="cot-vigencia" etiqueta="Vigencia" hint="días">
              <input id="cot-vigencia" type="number" min={1} max={365} className="field" value={p.vigencia_dias} onChange={(e) => cambiar('vigencia_dias', Number(e.target.value))} />
            </Campo>
            <Campo id="cot-prefijo" etiqueta="Prefijo del folio" hint={`${(p.prefijo_folio || 'COT').toUpperCase()}-0001`}>
              <input id="cot-prefijo" className="field uppercase" maxLength={10} value={p.prefijo_folio} onChange={(e) => cambiar('prefijo_folio', e.target.value)} />
            </Campo>
          </div>
          <Campo id="cot-condiciones" etiqueta="Condiciones" hint="forma de pago, tiempos de entrega, garantía">
            <textarea id="cot-condiciones" className="field min-h-24 py-2.5" maxLength={1500} value={p.condiciones} onChange={(e) => cambiar('condiciones', e.target.value)} />
          </Campo>
          <Campo id="cot-pie" etiqueta="Pie de página">
            <textarea id="cot-pie" className="field min-h-16 py-2.5" maxLength={300} value={p.pie} onChange={(e) => cambiar('pie', e.target.value)} />
          </Campo>
        </fieldset>

        {puede && errores.map((x) => <Aviso key={x} tipo="error">{x}</Aviso>)}
        {puede && (
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="btn-ghost" disabled={abriendo || errores.length > 0} onClick={verPdf}><FilePdf size={16} aria-hidden /> {abriendo ? 'Generando…' : 'Ver PDF real'}</button>
            <button type="submit" className="btn-primary" disabled={guardando || errores.length > 0}>{guardando ? 'Guardando…' : 'Guardar plantilla'}</button>
          </div>
        )}
      </form>

      <div className="lg:sticky lg:top-4 lg:self-start">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">Vista previa</p>
        <VistaCotizacion p={p} logoUrl={logoUrl} nombreNegocio={usuario?.nombre_negocio ?? ''} />
      </div>
    </div>
  )
}

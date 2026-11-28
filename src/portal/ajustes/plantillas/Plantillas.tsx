import { ArrowsClockwise, ChatText, Plus } from '@phosphor-icons/react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../../components'
import { api, ApiError } from '../../../lib/api'
import { useAuth } from '../../../lib/auth'
import { hace } from '../../../lib/formato'
import { conCuenta, ETIQUETA_CATEGORIA, ETIQUETA_ESTADO, etiquetaCuenta, nombreIdioma, textoDe, textoUso, TONO_ESTADO } from '../../../lib/plantillas'
import { esGerencia } from '../../../lib/roles'
import type { CategoriaPlantilla, CuentasPlantillas, EstadoPlantillaMeta, PlantillaTenant } from '../../../lib/tipos'
import { useApi } from '../../../lib/useApi'
import { Aviso, Chip } from '../../ui'
import { CrearPlantilla } from './CrearPlantilla'
import { DetallePlantilla } from './DetallePlantilla'

const ESTADOS: EstadoPlantillaMeta[] = ['APPROVED', 'PENDING', 'REJECTED', 'PAUSED', 'DISABLED']
const CATEGORIAS: CategoriaPlantilla[] = ['UTILITY', 'MARKETING', 'AUTHENTICATION']

/** Texto del error al hablar con Meta. Sin canal de WhatsApp, el arreglo está en Canales. */
function mensajeMeta(e: unknown): { texto: string; aCanales: boolean } {
  if (!(e instanceof ApiError)) return { texto: 'No se pudo hablar con Meta. Intenta de nuevo.', aCanales: false }
  if (e.codigo === 'scope_whatsapp_cloud_api_faltante') {
    return { texto: 'Tu conexión de WhatsApp no tiene permiso para administrar plantillas. Vuelve a conectar el número desde Canales.', aCanales: true }
  }
  if (e.status === 429) return { texto: 'Meta pidió esperar un momento. Intenta de nuevo en unos segundos.', aCanales: false }
  return { texto: e.message, aCanales: e.status === 502 }
}

/**
 * Ajustes → Plantillas: los mensajes pre-aprobados por Meta, lo único que se le puede mandar a un cliente cuando
 * pasaron 24 h desde su último mensaje. La lista es la copia local (rápida); al abrir la pestaña se pide una vez a
 * Meta (`sincronizar=true`) y luego con «Actualizar». Leen owner/superadmin/member; crean, prueban y borran
 * owner/superadmin, nunca desde «ver como» (el servidor lo rechaza igual: RUTAS_SENSIBLES).
 *
 * Varios números: las plantillas son de la cuenta de WhatsApp Business (WABA), no del número. Con más de una
 * cuenta (`/mis-cuentas`) aparece un selector y todo va con `?cuenta=`; los números de una misma cuenta comparten
 * lista. Si NeuroAPI no permite elegir cuenta (`bloqueo`), se puede mirar pero no crear, probar ni borrar.
 */
export function Plantillas() {
  const { usuario } = useAuth()
  const cuentasApi = useApi<CuentasPlantillas>('/plantillas-whatsapp/mis-cuentas')
  const info = cuentasApi.datos
  const cuentas = info?.cuentas ?? []
  const varias = cuentas.length > 1
  const sinWhatsapp = info !== null && info.proveedor === null
  const [elegida, setElegida] = useState<string | null>(null)
  // Por defecto, la cuenta del número principal (la de los avisos de cita).
  const cuenta = varias ? (cuentas.find((c) => c.clave === elegida) ?? cuentas.find((c) => c.de_avisos) ?? cuentas[0]).clave : null
  const cuentaActual = cuentas.find((c) => c.clave === cuenta) ?? null
  const nombreCuenta = varias && cuentaActual ? etiquetaCuenta(cuentaActual) : null
  const puedeEditar = esGerencia(usuario) && !usuario?.impersonado_por && !info?.bloqueo && !sinWhatsapp
  const [estado, setEstado] = useState<EstadoPlantillaMeta | ''>('')
  const [categoria, setCategoria] = useState<CategoriaPlantilla | ''>('')
  const params = new URLSearchParams()
  if (estado) params.set('estado', estado)
  if (categoria) params.set('categoria', categoria)
  // Se espera a saber las cuentas: con varias, la lista va siempre de una.
  const listo = info !== null || cuentasApi.error !== null
  const lista = useApi<PlantillaTenant[]>(listo ? conCuenta(`/plantillas-whatsapp${params.size ? `?${params}` : ''}`, cuenta) : null)
  const [sincronizando, setSincronizando] = useState(false)
  const [errorMeta, setErrorMeta] = useState<{ texto: string; aCanales: boolean } | null>(null)
  const [creando, setCreando] = useState(false)
  const [abierta, setAbierta] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const { recargar } = lista

  const sincronizar = useCallback(async () => {
    setSincronizando(true); setErrorMeta(null)
    try { await api<PlantillaTenant[]>(conCuenta('/plantillas-whatsapp?sincronizar=true', cuenta)); recargar(true) }
    catch (e) { setErrorMeta(mensajeMeta(e)) }
    finally { setSincronizando(false) }
  }, [recargar, cuenta])

  // Una vez al abrir la pestaña (y al cambiar de cuenta): el webhook mueve los estados, pero si se perdió un evento
  // la copia queda vieja. Sin WhatsApp conectado no hay nada que pedirle a Meta.
  const puedeSincronizar = info !== null && !sinWhatsapp
  useEffect(() => { if (puedeSincronizar) void sincronizar() }, [sincronizar, puedeSincronizar])

  const plantillas = lista.datos ?? []
  const filtrando = estado !== '' || categoria !== ''
  const ultima = plantillas.map((p) => p.sincronizada_en).filter((x): x is string => !!x).sort().at(-1)
  const detalle = plantillas.find((p) => p.nombre === abierta) ?? null

  return (
    <div className="space-y-4">
      <section className="card space-y-3 p-5" aria-labelledby="pl-t">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="pl-t" className="font-semibold">Plantillas de WhatsApp</h2>
            <p className="text-sm text-ink-muted">Mensajes aprobados por Meta. Son lo único que puedes enviarle a un cliente cuando pasaron más de 24 h desde su último mensaje.</p>
          </div>
          {puedeEditar && <button type="button" className="btn-primary shrink-0" onClick={() => setCreando(true)}><Plus size={16} aria-hidden /> Nueva plantilla</button>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Filtrar por estado" className="field w-auto min-w-40" value={estado} onChange={(e) => setEstado(e.target.value as EstadoPlantillaMeta | '')}>
            <option value="">Todos los estados</option>
            {ESTADOS.map((s) => <option key={s} value={s}>{ETIQUETA_ESTADO[s]}</option>)}
          </select>
          <select aria-label="Filtrar por tipo" className="field w-auto min-w-40" value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaPlantilla | '')}>
            <option value="">Todos los tipos</option>
            {CATEGORIAS.map((c) => <option key={c} value={c}>{ETIQUETA_CATEGORIA[c]}</option>)}
          </select>
          <button type="button" className="btn-ghost min-h-11 px-4 text-sm" onClick={() => void sincronizar()} disabled={sincronizando || !puedeSincronizar}>
            <ArrowsClockwise size={16} aria-hidden className={sincronizando ? 'animate-spin motion-reduce:animate-none' : ''} /> {sincronizando ? 'Actualizando…' : 'Actualizar desde Meta'}
          </button>
          {ultima && !sincronizando && <span className="text-xs text-ink-muted">Actualizada {hace(ultima) === 'ahora' ? 'ahora' : `hace ${hace(ultima)}`}</span>}
        </div>
      </section>

      {varias && (
        <section className="card space-y-3 p-5" aria-labelledby="pl-cuentas-t">
          <div>
            <h3 id="pl-cuentas-t" className="font-semibold">Cuenta de WhatsApp Business</h3>
            <p className="text-sm text-ink-muted">Las plantillas son de la cuenta, no del número: los números de una misma cuenta comparten la lista.</p>
          </div>
          <div role="radiogroup" aria-labelledby="pl-cuentas-t" className="grid gap-2 sm:grid-cols-2">
            {cuentas.map((c) => (
              <button key={c.clave} type="button" role="radio" aria-checked={c.clave === cuenta} onClick={() => { setOk(null); setAbierta(null); setElegida(c.clave) }}
                className={`cursor-pointer rounded-xl border p-3 text-left transition ${c.clave === cuenta ? 'border-primary bg-primary/5' : 'border-line hover:border-primary/40'}`}>
                <span className="block font-medium break-words">{etiquetaCuenta(c)}</span>
                <span className="mt-1 flex flex-wrap gap-1.5">
                  <Chip>{c.numeros.length === 1 ? '1 número' : `${c.numeros.length} números`}</Chip>
                  {c.de_avisos && <Chip tono="info">Avisos de cita</Chip>}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      {!varias && cuentas.length === 1 && cuentas[0].numeros.length > 1 && (
        <p className="text-sm text-ink-muted">Tus {cuentas[0].numeros.length} números están en la misma cuenta de WhatsApp Business y comparten estas plantillas.</p>
      )}
      {info?.bloqueo && <Aviso tipo="info">{info.mensaje_bloqueo}</Aviso>}
      {sinWhatsapp && (
        <Aviso tipo="info">Conecta un número de WhatsApp para crear plantillas. <Link to="/portal/canales" className="font-semibold underline">Ir a Canales</Link></Aviso>
      )}
      {errorMeta && (
        <Aviso tipo="error">{errorMeta.texto}{errorMeta.aCanales && <> <Link to="/portal/canales" className="font-semibold underline">Ir a Canales</Link></>}</Aviso>
      )}
      {lista.error && <Aviso tipo="error">{lista.error.message}</Aviso>}
      {ok && <Aviso tipo="ok">{ok}</Aviso>}

      {lista.cargando && !lista.datos ? (
        <div className="p-10 text-center"><Spinner /></div>
      ) : plantillas.length === 0 ? (
        <section className="card p-8 text-center">
          <ChatText size={32} className="mx-auto text-ink-muted" aria-hidden />
          <p className="mt-3 font-medium">{filtrando ? 'Ninguna plantilla con esos filtros.' : 'Todavía no tienes plantillas.'}</p>
          {!filtrando && <p className="mt-1 text-sm text-ink-muted">Crea una para retomar conversaciones viejas o avisar a tus clientes de un pedido o una cita.</p>}
          {!filtrando && puedeEditar && <button type="button" className="btn-primary mt-4" onClick={() => setCreando(true)}><Plus size={16} aria-hidden /> Nueva plantilla</button>}
        </section>
      ) : (
        <ul className="space-y-2">
          {plantillas.map((p) => (
            <li key={`${p.nombre}:${p.idioma}`}>
              <button type="button" onClick={() => { setOk(null); setAbierta(p.nombre) }}
                className="card flex w-full cursor-pointer flex-col gap-1.5 p-4 text-left transition hover:border-primary/40 focus-visible:ring-4 focus-visible:ring-primary/15">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold break-all">{p.nombre}</span>
                  <Chip tono={TONO_ESTADO[p.estado]}>{ETIQUETA_ESTADO[p.estado]}</Chip>
                  <Chip>{ETIQUETA_CATEGORIA[p.categoria]}</Chip>
                  <span className="text-xs text-ink-muted">{nombreIdioma(p.idioma)}</span>
                </span>
                <span className="line-clamp-2 text-sm text-ink-muted">{textoDe(p.componentes, 'BODY') ?? '—'}</span>
                {p.estado === 'REJECTED' && <span className="text-xs text-danger">Motivo: {p.motivo_rechazo || 'Meta no indicó el motivo'}</span>}
                {p.en_uso_por.map((u) => <span key={u.tipo} className="text-xs text-ink-muted">{textoUso(u)}</span>)}
              </button>
            </li>
          ))}
        </ul>
      )}

      {puedeEditar && (
        <CrearPlantilla abierto={creando} existentes={plantillas} cuenta={cuenta} nombreCuenta={nombreCuenta} onCerrar={() => setCreando(false)}
          onCreada={(p) => { setCreando(false); setOk(`«${p.nombre}» se envió a revisión de Meta.`); recargar(true) }} />
      )}
      <DetallePlantilla plantilla={detalle} puedeEditar={puedeEditar} cuenta={cuenta} nombreCuenta={nombreCuenta} onCerrar={() => setAbierta(null)}
        onEliminada={(nombre) => { setAbierta(null); setOk(`«${nombre}» se eliminó.`); recargar(true) }} />
    </div>
  )
}

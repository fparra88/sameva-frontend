import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../components'
import { api, ApiError } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { ETIQUETA_CATEGORIA, faltanValores, nombreIdioma, partesDe, textoDe } from '../../lib/plantillas'
import { esDeNegocio } from '../../lib/roles'
import type { PlantillaTenant } from '../../lib/tipos'
import { useApi } from '../../lib/useApi'
import { ValoresVariables } from '../ajustes/plantillas/DetallePlantilla'
import { VistaPrevia } from '../ajustes/plantillas/VistaPrevia'
import { Aviso, Chip, Dialogo } from '../ui'

/**
 * Elegir una plantilla aprobada, poner sus valores y mandarla al cliente de la conversación. Es lo único que se puede
 * enviar con la ventana de 24 h cerrada. La lista sale de `/conversaciones/{id}/plantillas` (no del catálogo de
 * Ajustes) porque quien atiende puede ser un vendedor. El servidor rechaza clientes que pidieron la baja.
 */
export function EnviarPlantilla({ conversacionId, abierto, onCerrar, onEnviada }: {
  conversacionId: string
  abierto: boolean
  onCerrar: () => void
  onEnviada: () => void
}) {
  const { usuario } = useAuth()
  const lista = useApi<PlantillaTenant[]>(abierto ? `/conversaciones/${conversacionId}/plantillas` : null)
  const [elegida, setElegida] = useState<string | null>(null)
  const [valores, setValores] = useState<string[]>([])
  const [encabezado, setEncabezado] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { if (abierto) { setElegida(null); setValores([]); setEncabezado(''); setError(null) } }, [abierto])

  const plantillas = lista.datos ?? []
  const p = plantillas.find((x) => x.nombre === elegida) ?? null

  const elegir = (nombre: string) => { setElegida(nombre); setValores([]); setEncabezado(''); setError(null) }

  const enviar = async () => {
    if (!p || enviando) return
    setEnviando(true); setError(null)
    try {
      await api(`/conversaciones/${conversacionId}/plantilla`, {
        method: 'POST', body: { nombre: p.nombre, valores_cuerpo: valores, valor_encabezado: p.variable_encabezado ? encabezado : null },
      })
      onEnviada()
    } catch (e) {
      // cliente_de_baja / plantilla_no_aprobada / 422 faltan valores: el servidor explica.
      setError(e instanceof ApiError ? e.message : 'No se pudo enviar la plantilla.')
    } finally { setEnviando(false) }
  }

  return (
    <Dialogo abierto={abierto} titulo="Enviar plantilla" onCerrar={onCerrar} ocupado={enviando} ancho="max-w-3xl">
      <p className="mt-1 text-sm text-ink-muted">Solo aparecen las aprobadas por Meta. Meta cobra cada plantilla enviada a tu cuenta de WhatsApp Business.</p>
      {lista.cargando && !lista.datos ? (
        <div className="p-8 text-center"><Spinner /></div>
      ) : lista.error ? (
        <div className="mt-4"><Aviso tipo="error">{lista.error.message}</Aviso></div>
      ) : plantillas.length === 0 ? (
        <div className="mt-4 space-y-2">
          <Aviso tipo="info">No tienes plantillas aprobadas todavía.</Aviso>
          {esDeNegocio(usuario) && <Link to="/portal/cuenta?vista=plantillas" className="btn-ghost min-h-9 px-4 text-sm">Ver plantillas en Ajustes</Link>}
        </div>
      ) : (
        <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="space-y-4">
            <ul className="max-h-64 space-y-1.5 overflow-y-auto" aria-label="Plantillas aprobadas">
              {plantillas.map((x) => (
                <li key={`${x.nombre}:${x.idioma}`}>
                  <button type="button" aria-pressed={x.nombre === elegida} onClick={() => elegir(x.nombre)} disabled={enviando}
                    className={`w-full cursor-pointer rounded-xl border p-3 text-left transition ${x.nombre === elegida ? 'border-primary bg-primary/5' : 'border-line hover:border-primary/40'}`}>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium break-all">{x.nombre}</span>
                      <Chip>{ETIQUETA_CATEGORIA[x.categoria]}</Chip>
                      <span className="text-xs text-ink-muted">{nombreIdioma(x.idioma)}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-sm text-ink-muted">{textoDe(x.componentes, 'BODY') ?? '—'}</span>
                  </button>
                </li>
              ))}
            </ul>
            {p && <ValoresVariables plantilla={p} valores={valores} onValores={setValores} encabezado={encabezado} onEncabezado={setEncabezado} deshabilitado={enviando} prefijo="bandeja-pl" />}
          </div>
          <div className="space-y-3 md:sticky md:top-4 md:self-start">
            {p ? <VistaPrevia partes={partesDe(p.componentes, valores, encabezado)} etiqueta="Lo que recibirá el cliente" />
              : <p className="rounded-2xl bg-muted p-4 text-sm text-ink-muted">Elige una plantilla para ver cómo llega.</p>}
            {error && <Aviso tipo="error">{error}</Aviso>}
            <button type="button" className="btn-primary w-full" onClick={enviar}
              disabled={!p || enviando || faltanValores(p.variables_cuerpo, valores, p.variable_encabezado, encabezado)}>
              {enviando ? 'Enviando…' : 'Enviar plantilla'}
            </button>
          </div>
        </div>
      )}
    </Dialogo>
  )
}

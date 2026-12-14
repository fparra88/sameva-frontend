import { EnvelopeSimple } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import type { CategoriaCorreo, PreferenciasCorreo as PreferenciasT } from '../../lib/tipos'
import { useApi } from '../../lib/useApi'
import { Aviso } from '../ui'

/**
 * Qué correos recibe esta cuenta. Cada interruptor se guarda al instante; apagar un correo no apaga la alerta en
 * la campana. Los correos de seguridad no se listan porque no se pueden apagar (la API tampoco los conoce).
 */
export function PreferenciasCorreo() {
  const { usuario } = useAuth()
  const prefs = useApi<PreferenciasT>('/preferencias/correo')
  const [categorias, setCategorias] = useState<CategoriaCorreo[]>([])
  const [guardando, setGuardando] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // En «ver como» se ve lo de la cuenta, pero no se toca (la API también lo rechaza).
  const soloLectura = !!usuario?.impersonado_por

  useEffect(() => { if (prefs.datos) setCategorias(prefs.datos.categorias) }, [prefs.datos])

  const cambiar = async (c: CategoriaCorreo) => {
    if (soloLectura || guardando) return
    const activo = !c.activo
    setError(null); setGuardando(c.id)
    setCategorias((lista) => lista.map((x) => (x.id === c.id ? { ...x, activo } : x)))
    try {
      const r = await api<PreferenciasT>('/preferencias/correo', { method: 'PUT', body: { categorias: { [c.id]: activo } } })
      setCategorias(r.categorias)
    } catch (err) {
      // Vuelve a lo guardado: el interruptor no puede quedar distinto de lo que hará el servidor.
      setCategorias((lista) => lista.map((x) => (x.id === c.id ? { ...x, activo: c.activo } : x)))
      setError(err instanceof ApiError ? err.message : 'No se pudo guardar tu preferencia.')
    } finally { setGuardando(null) }
  }

  if (!prefs.datos && prefs.cargando) return null
  if (prefs.error && !prefs.datos) return <Aviso tipo="error">{prefs.error.message}</Aviso>

  const todoApagado = categorias.length > 0 && categorias.every((c) => !c.activo)

  return (
    <section className="card space-y-3 p-5" aria-labelledby="correos-t">
      <header>
        <h2 id="correos-t" className="flex items-center gap-2 font-semibold"><EnvelopeSimple size={18} aria-hidden /> Correos</h2>
        <p className="text-sm text-ink-muted">Elige cuáles quieres recibir. Los avisos siguen apareciendo en la campana del portal.</p>
      </header>
      <ul className="divide-y divide-line">
        {categorias.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p id={`correo-${c.id}`} className="text-sm font-semibold">{c.etiqueta}</p>
              <p className="text-sm text-ink-muted">{c.descripcion}</p>
            </div>
            <button type="button" role="switch" aria-checked={c.activo} aria-labelledby={`correo-${c.id}`}
              disabled={soloLectura || guardando !== null} onClick={() => void cambiar(c)}
              className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${c.activo ? 'bg-primary' : 'bg-ink-muted/40'}`}>
              <span className={`absolute left-0.5 top-0.5 size-6 rounded-full bg-white shadow transition-transform ${c.activo ? 'translate-x-5' : ''}`} />
            </button>
          </li>
        ))}
      </ul>
      {todoApagado && <Aviso tipo="info">Apagaste todos los correos de avisos. Seguirás viendo las alertas en la campana del portal.</Aviso>}
      {error && <Aviso tipo="error">{error}</Aviso>}
      <p className="text-xs text-ink-muted">Siempre se envían, aunque apagues lo demás: el código de verificación, la recuperación de contraseña y las invitaciones.</p>
    </section>
  )
}

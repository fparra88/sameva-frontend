import { PaperPlaneTilt, Trash, Warning } from '@phosphor-icons/react'
import { useEffect, useState, type FormEvent } from 'react'
import { api, ApiError } from '../../../lib/api'
import { conCuenta, ETIQUETA_CATEGORIA, ETIQUETA_ESTADO, faltanValores, nombreIdioma, partesDe, textoUso, TONO_ESTADO } from '../../../lib/plantillas'
import type { PlantillaTenant } from '../../../lib/tipos'
import { Aviso, Chip, Dialogo } from '../../ui'
import { VistaPrevia } from './VistaPrevia'

/** Campos para los valores de las variables: los usan la prueba de aquí y el envío desde la Bandeja. */
export function ValoresVariables({ plantilla, valores, onValores, encabezado, onEncabezado, deshabilitado = false, prefijo }: {
  plantilla: PlantillaTenant
  valores: string[]
  onValores: (v: string[]) => void
  encabezado: string
  onEncabezado: (v: string) => void
  deshabilitado?: boolean
  prefijo: string
}) {
  if (!plantilla.variable_encabezado && plantilla.variables_cuerpo === 0) return null
  return (
    <fieldset className="space-y-2">
      <legend className="field-label">Valores del mensaje</legend>
      {plantilla.variable_encabezado && (
        <label className="flex items-center gap-2 text-sm">
          <span className="w-24 shrink-0 text-ink-muted">Encabezado</span>
          <input id={`${prefijo}-enc`} className="field" maxLength={200} value={encabezado} disabled={deshabilitado} onChange={(e) => onEncabezado(e.target.value)} />
        </label>
      )}
      {Array.from({ length: plantilla.variables_cuerpo }, (_, i) => (
        <label key={i} className="flex items-center gap-2 text-sm">
          <span className="w-24 shrink-0 font-mono text-ink-muted">{`{{${i + 1}}}`}</span>
          <input className="field" maxLength={200} value={valores[i] ?? ''} disabled={deshabilitado}
            onChange={(e) => onValores(Array.from({ length: plantilla.variables_cuerpo }, (_, j) => (j === i ? e.target.value : valores[j] ?? '')))} />
        </label>
      ))}
    </fieldset>
  )
}

/** Una plantilla: cómo se ve, en qué estado está, prueba (aprobadas) y borrado. Escribir es de owner/superadmin. */
export function DetallePlantilla({ plantilla, puedeEditar, onCerrar, onEliminada, cuenta, nombreCuenta }: {
  plantilla: PlantillaTenant | null
  /** Cuenta de WhatsApp Business de la plantilla (null = la única del negocio). */
  cuenta: string | null
  nombreCuenta?: string | null
  puedeEditar: boolean
  onCerrar: () => void
  onEliminada: (nombre: string) => void
}) {
  const [valores, setValores] = useState<string[]>([])
  const [encabezado, setEncabezado] = useState('')
  const [telefono, setTelefono] = useState('')
  const [ocupado, setOcupado] = useState<'prueba' | 'borrar' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [confirmando, setConfirmando] = useState(false)

  useEffect(() => {
    setValores([]); setEncabezado(''); setTelefono(''); setError(null); setOk(null); setConfirmando(false)
  }, [plantilla?.nombre])

  if (!plantilla) return null
  const p = plantilla
  const usosActivos = p.en_uso_por.filter((u) => u.activo)
  const telefonoLimpio = telefono.replace(/[\s\-+()]/g, '')

  const probar = async (e: FormEvent) => {
    e.preventDefault()
    if (ocupado) return
    setOcupado('prueba'); setError(null); setOk(null)
    try {
      await api(conCuenta(`/plantillas-whatsapp/${encodeURIComponent(p.nombre)}/prueba`, cuenta), {
        method: 'POST', body: { telefono: telefonoLimpio, valores_cuerpo: valores, valor_encabezado: p.variable_encabezado ? encabezado : null },
      })
      setOk('Prueba enviada. Revisa ese WhatsApp en unos segundos.')
    } catch (err) { setError(err instanceof ApiError ? err.message : 'No se pudo enviar la prueba.') }
    finally { setOcupado(null) }
  }

  const borrar = async () => {
    setOcupado('borrar'); setError(null)
    // Si un aviso encendido la usa, la confirmación de abajo ya lo dijo con su nombre: se manda forzar.
    const forzar = usosActivos.length > 0 ? '&forzar=true' : ''
    try {
      await api(conCuenta(`/plantillas-whatsapp/${encodeURIComponent(p.nombre)}?confirmar=true${forzar}`, cuenta), { method: 'DELETE' })
      onEliminada(p.nombre)
    } catch (err) {
      // 409 plantilla_en_uso: otra sesión encendió el aviso mientras tanto. Se vuelve a pedir confirmación.
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar la plantilla.')
      setConfirmando(false)
    } finally { setOcupado(null) }
  }

  const listoParaProbar = telefonoLimpio.length >= 8 && !faltanValores(p.variables_cuerpo, valores, p.variable_encabezado, encabezado)

  return (
    <Dialogo abierto titulo={p.nombre} onCerrar={onCerrar} ocupado={ocupado !== null} ancho="max-w-2xl">
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Chip tono={TONO_ESTADO[p.estado]}>{ETIQUETA_ESTADO[p.estado]}</Chip>
        <Chip>{ETIQUETA_CATEGORIA[p.categoria]}</Chip>
        <span className="text-sm text-ink-muted">{nombreIdioma(p.idioma)}</span>
        {nombreCuenta && <span className="text-sm text-ink-muted">· Cuenta de {nombreCuenta}</span>}
      </div>

      <div className="mt-4 space-y-4">
        {p.estado === 'REJECTED' && <Aviso tipo="error">Meta la rechazó: {p.motivo_rechazo || 'no indicó el motivo'}. Corrígela creando una nueva con otro nombre.</Aviso>}
        {p.estado === 'PENDING' && <Aviso tipo="info">Meta la está revisando. Suele tardar minutos, a veces hasta 24 h.</Aviso>}
        {(p.estado === 'PAUSED' || p.estado === 'DISABLED') && <Aviso tipo="info">Meta la {p.estado === 'PAUSED' ? 'pausó' : 'deshabilitó'} (suele ser por reportes o baja calidad). Mientras tanto no se puede enviar.</Aviso>}
        {p.en_uso_por.map((u) => <p key={u.tipo} className="text-sm text-ink-muted">{textoUso(u)}.</p>)}

        <VistaPrevia partes={partesDe(p.componentes, valores, encabezado)} />

        {error && <Aviso tipo="error">{error}</Aviso>}
        {ok && <Aviso tipo="ok">{ok}</Aviso>}

        {puedeEditar && p.estado === 'APPROVED' && (
          <form onSubmit={probar} className="card space-y-3 p-4" aria-labelledby="pl-prueba-t">
            <h3 id="pl-prueba-t" className="font-semibold">Enviar una prueba</h3>
            <div>
              <label htmlFor="pl-tel" className="field-label">WhatsApp de destino <span className="font-normal text-ink-muted">· con código de país</span></label>
              <input id="pl-tel" className="field" inputMode="tel" placeholder="593999999999" maxLength={20} value={telefono} disabled={ocupado !== null} onChange={(e) => setTelefono(e.target.value)} />
            </div>
            <ValoresVariables plantilla={p} valores={valores} onValores={setValores} encabezado={encabezado} onEncabezado={setEncabezado} deshabilitado={ocupado !== null} prefijo="pl-prueba" />
            <p className="text-xs text-ink-muted">Meta cobra cada plantilla enviada a tu cuenta de WhatsApp Business, también las pruebas.</p>
            <button type="submit" className="btn-primary" disabled={!listoParaProbar || ocupado !== null}><PaperPlaneTilt size={16} aria-hidden /> {ocupado === 'prueba' ? 'Enviando…' : 'Enviar prueba'}</button>
          </form>
        )}

        {puedeEditar && (
          <div className="border-t border-line pt-4">
            {!confirmando ? (
              <button type="button" className="btn-ghost text-danger" onClick={() => setConfirmando(true)} disabled={ocupado !== null}><Trash size={16} aria-hidden /> Eliminar plantilla</button>
            ) : (
              <div className="space-y-3 rounded-xl bg-danger/10 p-4 text-sm text-danger" role="alert">
                <p className="flex items-start gap-2 font-semibold"><Warning size={16} className="mt-0.5 shrink-0" aria-hidden /> Se borra también en Meta y no se puede deshacer.</p>
                {nombreCuenta && <p>Deja de estar disponible para todos los números de esa cuenta ({nombreCuenta}).</p>}
                {usosActivos.map((u) => (
                  <p key={u.tipo}>{u.tipo === 'recordatorio' ? 'El recordatorio de citas' : 'El aviso de cancelación'} usa esta plantilla y está encendido: se apagará y tus clientes dejarán de recibirlo.</p>
                ))}
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-primary bg-danger" onClick={borrar} disabled={ocupado !== null}>{ocupado === 'borrar' ? 'Eliminando…' : usosActivos.length ? 'Eliminar y apagar el aviso' : 'Sí, eliminar'}</button>
                  <button type="button" className="btn-ghost" onClick={() => setConfirmando(false)} disabled={ocupado !== null}>Cancelar</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Dialogo>
  )
}

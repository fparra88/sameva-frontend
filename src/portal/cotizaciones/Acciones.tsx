import { FilePdf, PaperPlaneTilt } from '@phosphor-icons/react'
import { useState } from 'react'
import { ApiError } from '../../lib/api'
import { abrirPdf, fechaVigencia, pdfCotizacion, reenviarCotizacion } from '../../lib/cotizacion'
import type { Cotizacion } from '../../lib/tipos'
import { Chip, Dialogo } from '../ui'

type Basica = Pick<Cotizacion, 'id' | 'folio' | 'vencida' | 'vigencia_hasta'>

/** Estado de la cotización para un vistazo: vigente o vencida, con la fecha. */
export function ChipVigencia({ c }: { c: Pick<Cotizacion, 'vencida' | 'vigencia_hasta'> }) {
  return c.vencida
    ? <Chip tono="aviso">Venció el {fechaVigencia(c.vigencia_hasta)}</Chip>
    : <Chip tono="ok">Vigente hasta {fechaVigencia(c.vigencia_hasta)}</Chip>
}

/** Abre el PDF tal como se emitió, en otra pestaña. */
export function BotonVerPdf({ c, onError }: { c: Basica; onError: (m: string) => void }) {
  const [abriendo, setAbriendo] = useState(false)
  const abrir = async () => {
    setAbriendo(true)
    try { await abrirPdf(pdfCotizacion(c.id)) }
    catch (e) { onError(e instanceof ApiError ? e.message : 'No se pudo abrir el PDF.') }
    finally { setAbriendo(false) }
  }
  return (
    <button type="button" className="btn-ghost min-h-10" disabled={abriendo} onClick={abrir} aria-label={`Ver PDF de ${c.folio}`}>
      <FilePdf size={16} aria-hidden /> {abriendo ? 'Abriendo…' : 'Ver PDF'}
    </button>
  )
}

/**
 * Manda otra vez el MISMO PDF por WhatsApp (mismo folio). Si ya venció, antes pide confirmación:
 * quien la recibe vería una vigencia pasada.
 */
export function BotonReenviar({ c, conversacionId, onHecho, onError }: {
  c: Basica
  /** null = la conversación ya no existe (no hay a dónde mandarla). */
  conversacionId: string | null
  onHecho: () => void
  onError: (m: string) => void
}) {
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const enviar = async () => {
    if (!conversacionId) return
    setEnviando(true); setConfirmando(false)
    try { await reenviarCotizacion(conversacionId, c.id); onHecho() }
    catch (e) { onError(e instanceof ApiError ? e.message : 'No se pudo reenviar la cotización.') }
    finally { setEnviando(false) }
  }

  return (
    <>
      <button type="button" className="btn-ghost min-h-10" disabled={!conversacionId || enviando} aria-label={`Reenviar ${c.folio}`}
        title={conversacionId ? 'Volver a enviarla por WhatsApp' : 'La conversación de esta cotización ya no existe'}
        onClick={() => (c.vencida ? setConfirmando(true) : enviar())}>
        <PaperPlaneTilt size={16} aria-hidden /> {enviando ? 'Enviando…' : 'Reenviar'}
      </button>
      <Dialogo abierto={confirmando} titulo="Esta cotización ya venció" onCerrar={() => setConfirmando(false)}>
        <p className="mt-2 text-sm text-ink-muted">
          La {c.folio} venció el {fechaVigencia(c.vigencia_hasta)}. Si la reenvías, el cliente verá esa fecha en el PDF.
          Para cambiar precios o vigencia, cierra esto y usa «Duplicar como nueva».
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setConfirmando(false)}>Cancelar</button>
          <button type="button" className="btn-primary" onClick={enviar}>Enviar de todos modos</button>
        </div>
      </Dialogo>
    </>
  )
}

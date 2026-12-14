import { Robot } from '@phosphor-icons/react'
import { useState } from 'react'
import { useAuth } from '../../lib/auth'
import { dineroCot, fechaEmision } from '../../lib/cotizacion'
import type { Cotizacion } from '../../lib/tipos'
import { useApi } from '../../lib/useApi'
import { Chip } from '../ui'
import { BotonReenviar, BotonVerPdf, ChipVigencia } from './Acciones'
import { DetalleCotizacion } from './DetalleCotizacion'

/**
 * Cotizaciones de ESTE cliente (bloque de la ficha del contacto): ver el PDF, reenviarlo a esta conversación o abrir
 * el detalle. Si no tiene ninguna, o el rol/plan no puede verlas, no pinta nada.
 */
export function CotizacionesContacto({ userId, conversacionId, canal }: {
  userId: string | null
  conversacionId: string | null
  canal: string
}) {
  const { usuario } = useAuth()
  const lista = useApi<Cotizacion[]>(userId ? `/cotizaciones?user_id=${userId}&limite=20` : null)
  const [abierta, setAbierta] = useState<string | null>(null)
  const [fallo, setFallo] = useState<string | null>(null)
  const filas = lista.datos ?? []
  if (!filas.length) return null

  // Reenviar solo tiene sentido en el chat de WhatsApp de este mismo cliente, y no desde «ver como».
  const puedeReenviar = canal === 'whatsapp' && conversacionId !== null && !usuario?.impersonado_por

  return (
    <section className="border-b border-line px-4 py-4" aria-label="Cotizaciones del cliente">
      <h3 className="mb-2.5 text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">Cotizaciones ({filas.length})</h3>
      <ul className="space-y-2">
        {filas.map((c) => (
          <li key={c.id} className="rounded-xl border border-line p-2.5">
            <button type="button" onClick={() => setAbierta(c.id)} className="block w-full text-left" aria-label={`Abrir cotización ${c.folio}`}>
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{c.folio}</span>
                <span className="tabular-nums text-sm font-semibold">{dineroCot(c.total)}</span>
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-1.5">
                <ChipVigencia c={c} />
                {c.emitida_por_agente && <Chip tono="info"><Robot size={12} aria-hidden /> IA</Chip>}
                <span className="text-xs text-ink-muted">{fechaEmision(c.created_at)}{c.envios > 1 ? ` · enviada ${c.envios}×` : ''}</span>
              </span>
            </button>
            <div className="mt-1.5 flex gap-1">
              <BotonVerPdf c={c} onError={setFallo} />
              {puedeReenviar && <BotonReenviar c={c} conversacionId={conversacionId} onError={setFallo} onHecho={() => { setFallo(null); lista.recargar(true) }} />}
            </div>
          </li>
        ))}
      </ul>
      {fallo && <p role="alert" className="mt-2 rounded-xl bg-danger/10 p-2.5 text-sm text-danger">{fallo}</p>}
      <DetalleCotizacion id={abierta} onCerrar={() => setAbierta(null)} onCambio={() => lista.recargar(true)} />
    </section>
  )
}

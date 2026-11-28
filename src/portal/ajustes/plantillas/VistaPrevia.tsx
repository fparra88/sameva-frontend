import { ArrowBendUpLeft, ArrowSquareOut, Phone } from '@phosphor-icons/react'
import type { PartesPlantilla } from '../../../lib/plantillas'

/**
 * Cómo la ve el cliente en WhatsApp: una burbuja con encabezado, cuerpo, pie y botones. La comparten el creador
 * (con los ejemplos), el detalle y el envío desde la Bandeja (con los valores reales). Una variable sin valor se
 * muestra como {{n}} para que se note lo que falta.
 */
export function VistaPrevia({ partes, etiqueta = 'Vista previa' }: { partes: PartesPlantilla; etiqueta?: string }) {
  const vacia = !partes.encabezado && !partes.cuerpo.trim() && !partes.pie
  return (
    <figure aria-label={etiqueta} className="rounded-2xl bg-muted p-3">
      <figcaption className="mb-2 text-xs font-semibold text-ink-muted">{etiqueta}</figcaption>
      <div className="max-w-xs rounded-2xl rounded-tl-md border border-line bg-surface text-sm shadow-sm">
        <div className="space-y-1 px-3.5 py-2.5">
          {vacia && <p className="text-ink-muted">Escribe el cuerpo para ver el mensaje.</p>}
          {partes.encabezado && <p className="font-semibold break-words">{partes.encabezado}</p>}
          {partes.cuerpo.trim() && <p className="whitespace-pre-wrap break-words">{partes.cuerpo}</p>}
          {partes.pie && <p className="text-xs text-ink-muted break-words">{partes.pie}</p>}
        </div>
        {partes.botones.length > 0 && (
          <ul className="divide-y divide-line border-t border-line">
            {partes.botones.map((b, i) => (
              <li key={i} className="flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-accent">
                {b.tipo === 'URL' ? <ArrowSquareOut size={14} aria-hidden /> : b.tipo === 'PHONE_NUMBER' ? <Phone size={14} aria-hidden /> : <ArrowBendUpLeft size={14} aria-hidden />}
                <span className="truncate">{b.texto || 'Botón'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </figure>
  )
}

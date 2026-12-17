import { ArrowSquareOut } from '@phosphor-icons/react'
import { fechaCorta } from '../../lib/formato'
import { urlHttps, type TikTokVideo } from './hilo'
import { VISTA } from './textos'

interface Props {
  videos: TikTokVideo[]
  seleccionado: string | null
  onElegir: (videoId: string) => void
  hayMas: boolean
  cargandoMas: boolean
  onMas: () => void
}

/** Videos de la cuenta con sus contadores «recibidos en OperativAI» (RF-12 CA6). Sin avatares de terceros. */
export function ListaVideos({ videos, seleccionado, onElegir, hayMas, cargandoMas, onMas }: Props) {
  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {videos.map((v) => {
          const portada = urlHttps(v.portada_url)
          const enlace = urlHttps(v.enlace_https)
          const activo = v.video_id === seleccionado
          return (
            <li key={v.video_id} className={`min-w-0 rounded-xl border p-3 transition ${activo ? 'border-primary bg-primary-soft/40' : 'border-line bg-surface'}`}>
              <button type="button" onClick={() => onElegir(v.video_id)} aria-pressed={activo}
                className="flex w-full min-w-0 cursor-pointer items-start gap-3 text-left">
                {portada && (
                  <img src={portada} alt="" loading="lazy" referrerPolicy="no-referrer"
                    className="h-16 w-12 shrink-0 rounded-lg bg-muted object-cover" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-semibold">{v.titulo?.trim() || VISTA.sinTitulo}</span>
                  {v.fecha && <span className="block text-xs text-ink-muted">{fechaCorta(v.fecha)}</span>}
                  <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-muted">
                    <span>{`${v.total_recibidos} recibidos en OperativAI`}</span>
                    <span className={v.sin_responder > 0 ? 'font-semibold text-ink' : ''}>{`${v.sin_responder} sin responder`}</span>
                  </span>
                </span>
              </button>
              {enlace && (
                <a href={enlace} target="_blank" rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                  {VISTA.abrirEnTikTok} <ArrowSquareOut size={12} aria-hidden />
                </a>
              )}
            </li>
          )
        })}
      </ul>
      {hayMas && (
        <button type="button" className="btn-ghost min-h-9 w-full px-3" onClick={onMas} disabled={cargandoMas}>
          {cargandoMas ? 'Cargando…' : VISTA.verMasVideos}
        </button>
      )}
      <p className="text-xs text-ink-muted">{VISTA.conteoNota}</p>
    </div>
  )
}

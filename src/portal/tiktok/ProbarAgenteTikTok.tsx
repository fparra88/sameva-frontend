import { Flask } from '@phosphor-icons/react'
import { useState } from 'react'
import { api } from '../../lib/api'
import { Aviso, Dialogo } from '../ui'
import { mensajeDeError } from './HiloComentarios'
import type { TikTokPrueba } from './hilo'
import { PRUEBA } from './textos'

/**
 * «Probar agente» (RF-23, solo owner/superadmin con escritura vigente): muestra la respuesta que el agente publicaría
 * para un comentario de ejemplo. No publica, no cobra y no cuenta para los límites; el servidor valida la salida.
 */
export function ProbarAgenteTikTok() {
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState('')
  const [titulo, setTitulo] = useState('')
  const [probando, setProbando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultado, setResultado] = useState<TikTokPrueba | null>(null)

  const largo = texto.trim().length
  const excede = texto.length > PRUEBA.maximo
  const invalido = largo === 0 || excede

  const cerrar = () => { if (!probando) setAbierto(false) }
  const probar = async () => {
    if (invalido || probando) return
    setProbando(true); setError(null); setResultado(null)
    try {
      const cuerpo: { texto: string; titulo_video?: string } = { texto: texto.trim() }
      if (titulo.trim()) cuerpo.titulo_video = titulo.trim()
      setResultado(await api<TikTokPrueba>('/tiktok/agente/probar', { method: 'POST', body: cuerpo }))
    } catch (e) { setError(mensajeDeError(e)) } finally { setProbando(false) }
  }

  return (
    <>
      <button type="button" className="btn-ghost min-h-9 px-3" onClick={() => setAbierto(true)}>
        <Flask size={16} aria-hidden /> {PRUEBA.boton}
      </button>
      <Dialogo abierto={abierto} titulo={PRUEBA.titulo} onCerrar={cerrar} ocupado={probando}>
        <p className="mt-2 text-sm text-ink-muted">{PRUEBA.explicacion}</p>
        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="tt-prueba-texto" className="text-sm font-semibold">{PRUEBA.etiquetaComentario}</label>
            <textarea id="tt-prueba-texto" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)}
              className="mt-1 w-full min-w-0 rounded-xl border border-line bg-surface p-3 text-sm outline-none transition focus:border-primary" />
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              {excede ? <span role="alert" className="text-xs text-danger">{PRUEBA.excede}</span> : <span />}
              <span className={`text-xs ${excede ? 'font-semibold text-danger' : 'text-ink-muted'}`}>{`${texto.length}/${PRUEBA.maximo}`}</span>
            </div>
          </div>
          <div>
            <label htmlFor="tt-prueba-titulo" className="text-sm font-semibold">{PRUEBA.etiquetaTitulo}</label>
            <input id="tt-prueba-titulo" type="text" maxLength={300} value={titulo} onChange={(e) => setTitulo(e.target.value)}
              className="mt-1 min-h-10 w-full min-w-0 rounded-xl border border-line bg-surface px-3 text-sm outline-none transition focus:border-primary" />
          </div>
          {error && <Aviso tipo="error">{error}</Aviso>}
          {resultado && (
            <div className="space-y-2 rounded-xl border border-line p-3">
              <p className="text-xs font-semibold text-ink-muted">{PRUEBA.resultado}</p>
              {resultado.texto
                ? <p className="whitespace-pre-wrap break-words text-sm">{resultado.texto}</p>
                : !resultado.motivo && <p className="text-sm text-ink-muted">{PRUEBA.sinTexto}</p>}
              {resultado.publicaria
                ? <Aviso tipo="ok">{PRUEBA.seriaPublicada}</Aviso>
                : <Aviso tipo="error">{resultado.motivo || PRUEBA.noPublicaria}</Aviso>}
            </div>
          )}
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={cerrar} disabled={probando}>{PRUEBA.cerrar}</button>
          <button type="button" className="btn-primary" onClick={() => void probar()} disabled={invalido || probando}>
            {probando ? PRUEBA.probando : PRUEBA.probar}
          </button>
        </div>
      </Dialogo>
    </>
  )
}

import { useState } from 'react'
import { api, ApiError } from '../../lib/api'
import type { TikTokBorrado } from '../../lib/tipos'
import { Aviso, Dialogo } from '../ui'
import { BORRADO } from './textos'

/**
 * «Borrar datos de TikTok» (RF-32): botón + confirmación explícita. La API exige que no haya cuenta activa
 * (409 `tiktok_cuenta_activa`) y no pide la familia, así que el botón solo lo monta quien decide que aplica.
 */
export function BorrarDatosTikTok({ onBorrado }: { onBorrado?: () => void }) {
  const [abierto, setAbierto] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultado, setResultado] = useState<string | null>(null)

  const cerrar = () => { setAbierto(false); setError(null) }
  const confirmar = async () => {
    setBorrando(true); setError(null); setResultado(null)
    try {
      const r = await api<TikTokBorrado>('/tiktok/datos', { method: 'DELETE' })
      setResultado(r?.borrado === false ? BORRADO.sinDatos : BORRADO.hecho)
      setAbierto(false)
      onBorrado?.()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudieron borrar los datos de TikTok.')
    } finally { setBorrando(false) }
  }

  return (
    <div className="space-y-2">
      {resultado && <Aviso tipo="ok">{resultado}</Aviso>}
      <button type="button" className="btn-ghost min-h-9 px-3 hover:text-danger" onClick={() => { setResultado(null); setAbierto(true) }}>
        {BORRADO.boton}
      </button>
      <Dialogo abierto={abierto} titulo={BORRADO.titulo} onCerrar={cerrar} ocupado={borrando}>
        <p className="mt-2 text-sm text-ink-muted">{BORRADO.explicacion}</p>
        {error && <div className="mt-3"><Aviso tipo="error">{error}</Aviso></div>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={cerrar} disabled={borrando}>Cancelar</button>
          <button type="button" className="btn-primary !bg-danger" onClick={confirmar} disabled={borrando}>
            {borrando ? 'Borrando…' : BORRADO.confirmar}
          </button>
        </div>
      </Dialogo>
    </div>
  )
}

// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PreferenciasCorreo as PreferenciasT } from '../../lib/tipos'

let usuario: Record<string, unknown> = {}
vi.mock('../../lib/auth', () => ({ useAuth: () => ({ usuario }) }))

const api = vi.fn()
vi.mock('../../lib/api', () => ({ api: (...a: unknown[]) => api(...a), ApiError: class extends Error { constructor(public status: number, mensaje: string) { super(mensaje) } } }))

let prefs: PreferenciasT
vi.mock('../../lib/useApi', () => ({
  useApi: () => ({ datos: prefs, cargando: false, error: null, recargar: vi.fn() }),
}))

import { ApiError } from '../../lib/api'
import { PreferenciasCorreo } from './PreferenciasCorreo'

const base: PreferenciasT = {
  categorias: [
    { id: 'ventas', etiqueta: 'Ventas y leads', descripcion: 'Leads', activo: true },
    { id: 'agenda', etiqueta: 'Agenda', descripcion: 'Citas', activo: true },
  ],
}

beforeEach(() => { usuario = { role: 'owner' }; prefs = structuredClone(base); api.mockReset() })
afterEach(cleanup)

describe('PreferenciasCorreo', () => {
  it('muestra un interruptor por categoría, todos activos por defecto', () => {
    render(<PreferenciasCorreo />)
    const sw = screen.getAllByRole('switch')
    expect(sw).toHaveLength(2)
    expect(sw.every((s) => s.getAttribute('aria-checked') === 'true')).toBe(true)
  })

  it('apaga solo la categoría tocada con PUT y refleja lo que responde la API', async () => {
    api.mockResolvedValue({ categorias: [{ ...base.categorias[0], activo: false }, base.categorias[1]] })
    render(<PreferenciasCorreo />)
    fireEvent.click(screen.getByRole('switch', { name: 'Ventas y leads' }))
    await waitFor(() => expect(api).toHaveBeenCalledWith('/preferencias/correo', { method: 'PUT', body: { categorias: { ventas: false } } }))
    expect(screen.getByRole('switch', { name: 'Ventas y leads' }).getAttribute('aria-checked')).toBe('false')
    expect(screen.getByRole('switch', { name: 'Agenda' }).getAttribute('aria-checked')).toBe('true')
  })

  it('si falla el guardado, el interruptor vuelve a su estado y se avisa', async () => {
    api.mockRejectedValue(new ApiError(500, 'Sin conexión'))
    render(<PreferenciasCorreo />)
    fireEvent.click(screen.getByRole('switch', { name: 'Agenda' }))
    await screen.findByText('Sin conexión')
    expect(screen.getByRole('switch', { name: 'Agenda' }).getAttribute('aria-checked')).toBe('true')
  })

  it('en «ver como» los interruptores no se pueden tocar', () => {
    usuario = { role: 'owner', impersonado_por: 'gerente@x.com' }
    render(<PreferenciasCorreo />)
    const sw = screen.getByRole('switch', { name: 'Ventas y leads' })
    expect((sw as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(sw)
    expect(api).not.toHaveBeenCalled()
  })

  it('avisa cuando se apaga todo y recuerda que la campana sigue', () => {
    prefs = { categorias: base.categorias.map((c) => ({ ...c, activo: false })) }
    render(<PreferenciasCorreo />)
    expect(screen.getByText(/Apagaste todos los correos/)).toBeTruthy()
  })
})

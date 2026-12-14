// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ConfigAvisos } from '../../lib/tipos'

const recargarUsuario = vi.fn().mockResolvedValue(undefined)
let usuario: Record<string, unknown> = {}
vi.mock('../../lib/auth', () => ({ useAuth: () => ({ usuario, recargarUsuario }) }))

const api = vi.fn()
vi.mock('../../lib/api', () => ({
  api: (...a: unknown[]) => api(...a),
  enModoSoporte: () => false,
  ApiError: class extends Error {},
}))

let config: ConfigAvisos
vi.mock('../../lib/useApi', () => ({
  useApi: () => ({ datos: config, cargando: false, error: null, recargar: vi.fn() }),
}))

import { AvisosCita } from './AvisosCita'
import { BannerOfertaAvisos } from './BannerOfertaAvisos'

const base: ConfigAvisos = {
  oferta: 'pendiente', calendario_activo: true, numero_emisor_ok: true, mensaje: null,
  funciones: [
    { tipo: 'recordatorio', nombre: 'recordatorio_cita', texto: 'Hola', activa: false, estado_plantilla: 'NO_CREADA', motivo_rechazo: null },
    { tipo: 'cancelacion', nombre: 'cancelacion_cita', texto: 'Adiós', activa: false, estado_plantilla: 'NO_CREADA', motivo_rechazo: null },
  ],
}

beforeEach(() => { usuario = { role: 'owner', onboarding_pendiente: false, oferta_avisos_cita_pendiente: true }; config = structuredClone(base); api.mockReset() })
afterEach(cleanup)

describe('AvisosCita', () => {
  it('acepta la oferta con POST /avisos-cita/oferta y refresca al usuario', async () => {
    api.mockResolvedValue({ ...base, oferta: 'aceptada', mensaje: 'Listo' })
    render(<MemoryRouter><AvisosCita /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Activar avisos' }))
    await waitFor(() => expect(api).toHaveBeenCalledWith('/avisos-cita/oferta', { method: 'POST', body: { accion: 'aceptar' } }))
    await waitFor(() => expect(recargarUsuario).toHaveBeenCalled())
  })

  it('enciende un solo aviso con PATCH', async () => {
    config.oferta = 'aceptada'
    api.mockResolvedValue(config)
    render(<MemoryRouter><AvisosCita /></MemoryRouter>)
    fireEvent.click(screen.getAllByRole('button', { name: 'Crear y activar' })[1])
    await waitFor(() => expect(api).toHaveBeenCalledWith('/avisos-cita/config', { method: 'PATCH', body: { cancelacion_activo: true } }))
  })

  it('un member ve el estado pero no los botones', () => {
    usuario = { role: 'member' }
    render(<MemoryRouter><AvisosCita /></MemoryRouter>)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('sin número emisor no deja activar', () => {
    config.numero_emisor_ok = false
    render(<MemoryRouter><AvisosCita /></MemoryRouter>)
    expect((screen.getByRole('button', { name: 'Activar avisos' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('BannerOfertaAvisos', () => {
  it('aparece solo con oferta pendiente y para la gerencia', () => {
    const { container, rerender } = render(<MemoryRouter><BannerOfertaAvisos /></MemoryRouter>)
    expect(screen.getByText('Revisar')).toBeTruthy()
    usuario = { role: 'member', oferta_avisos_cita_pendiente: true }
    rerender(<MemoryRouter><BannerOfertaAvisos /></MemoryRouter>)
    expect(container.textContent).toBe('')
    usuario = { role: 'owner', oferta_avisos_cita_pendiente: false }
    rerender(<MemoryRouter><BannerOfertaAvisos /></MemoryRouter>)
    expect(container.textContent).toBe('')
  })
})

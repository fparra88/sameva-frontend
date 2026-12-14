// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const reenviar = vi.fn()
vi.mock('../../lib/cotizacion', async (orig) => ({ ...(await orig<typeof import('../../lib/cotizacion')>()), reenviarCotizacion: (...a: unknown[]) => reenviar(...a) }))

import { fechaVigencia, partidasABorrador } from '../../lib/cotizacion'
import type { CotizacionDetalle } from '../../lib/tipos'
import { BotonReenviar } from './Acciones'

afterEach(() => { cleanup(); reenviar.mockReset() })

const cot = (vencida: boolean) => ({ id: 'c1', folio: 'COT-0001', vencida, vigencia_hasta: '2026-01-05' })

describe('BotonReenviar', () => {
  it('reenvía directo una cotización vigente', async () => {
    reenviar.mockResolvedValue({})
    const onHecho = vi.fn()
    render(<BotonReenviar c={cot(false)} conversacionId="conv1" onHecho={onHecho} onError={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar COT-0001' }))
    await waitFor(() => expect(onHecho).toHaveBeenCalled())
    expect(reenviar).toHaveBeenCalledWith('conv1', 'c1')
  })

  it('una vencida pide confirmación antes de enviar', async () => {
    reenviar.mockResolvedValue({})
    const onHecho = vi.fn()
    render(<BotonReenviar c={cot(true)} conversacionId="conv1" onHecho={onHecho} onError={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar COT-0001' }))
    expect(reenviar).not.toHaveBeenCalled()
    expect(screen.getByText(/ya venció/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(reenviar).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar COT-0001' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar de todos modos' }))
    await waitFor(() => expect(onHecho).toHaveBeenCalled())
  })

  it('sin conversación no se puede reenviar', () => {
    render(<BotonReenviar c={cot(false)} conversacionId={null} onHecho={vi.fn()} onError={vi.fn()} />)
    expect((screen.getByRole('button', { name: 'Reenviar COT-0001' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('helpers', () => {
  it('la vigencia sin hora no se corre un día', () => {
    expect(fechaVigencia('2026-12-30')).toContain('30')
  })

  it('duplicar conserva descripción, cantidad y precio', () => {
    const d = { partidas: [{ orden: 1, descripcion: 'Sala', cantidad: '2.000', precio_unitario: '1250.00', importe: '2500.00' }] } as unknown as CotizacionDetalle
    expect(partidasABorrador(d)).toEqual([{ descripcion: 'Sala', cantidad: '2', precio_unitario: '1250' }])
  })
})

// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let usuario: Record<string, unknown> = {}
vi.mock('../../../lib/auth', () => ({ useAuth: () => ({ usuario }) }))
const llamadas: { ruta: string; method?: string; body?: unknown }[] = []
const producto = {
  id: 'p1', nombre: 'Martillo', sku: 'M-1', descripcion: null, categoria: null, unidad: 'pieza', precio: '150.00', costo: null,
  existencia: '4.000', minimo: '5.000', visible_clientes: true, actualizado_en: '2026-12-21T00:00:00Z',
}
const config = { inventario_agente: true, clientes_agente: false, telefonos: [] }
vi.mock('../../../lib/api', async (original) => {
  const real = await original<typeof import('../../../lib/api')>()
  return { ...real, api: async (ruta: string, o: { method?: string; body?: unknown } = {}) => {
    if (o.method) { llamadas.push({ ruta, method: o.method, body: o.body }); return ruta.startsWith('/gestion/config') ? { ...config, ...(o.body as object) } : producto }
    if (ruta.startsWith('/gestion/productos')) return { items: [producto], total: 1 }
    if (ruta === '/gestion/resumen') return { productos: 1, agotados: 0, bajo_minimo: 1, clientes: 0 }
    if (ruta === '/gestion/config') return config
    return []
  } }
})

import { aNumero, conSigno, describirCambios, existenciaTras, nivelDe, telefonoLegible } from '../../../lib/gestion'
import { GestionNegocio } from './GestionNegocio'

const abrir = (seccion = '') => render(<MemoryRouter initialEntries={[`/portal/herramientas?categoria=negocio&seccion=${seccion}`]}><GestionNegocio onCambio={() => {}} /></MemoryRouter>)
beforeEach(() => { usuario = { role: 'owner' }; llamadas.length = 0 })
afterEach(cleanup)

describe('reglas', () => {
  it('números, niveles y textos', () => {
    expect([aNumero(''), aNumero('1,5'), aNumero('-2'), aNumero('x')]).toEqual([null, 1.5, undefined, undefined])
    expect(existenciaTras(0.3, 'salida', 0.1)).toBe(0.2)
    expect(nivelDe({ existencia: '0.000', minimo: '0' })).toBe('agotado')
    expect(nivelDe({ existencia: '5.000', minimo: '5.000' })).toBe('bajo')
    expect(nivelDe({ existencia: '1', minimo: '0' })).toBe('ok')
    expect([conSigno('2.500'), conSigno('-3.000')]).toEqual(['+2.5', '-3'])
    expect(telefonoLegible('525512345678')).toBe('+52 55 1234 5678')
    expect(describirCambios({ cambios: { precio: { antes: null, despues: '160' }, direccion: {} } })).toBe('precio: vacío → 160 · cambió dirección')
  })
})

describe('Gestión de Negocio', () => {
  it('registra una salida y no deja sacar más de lo que hay', async () => {
    abrir()
    fireEvent.click(await screen.findByRole('button', { name: 'Mover existencia de Martillo' }))
    fireEvent.click(screen.getByRole('radio', { name: /Salida/ }))
    fireEvent.change(screen.getByLabelText('Cantidad'), { target: { value: '5' } })
    const registrar = screen.getByRole('button', { name: 'Registrar' }) as HTMLButtonElement
    expect(registrar.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Cantidad'), { target: { value: '3' } })
    fireEvent.click(registrar)
    await waitFor(() => expect(llamadas).toEqual([{ ruta: '/gestion/productos/p1/movimientos', method: 'POST', body: { tipo: 'salida', cantidad: 3, motivo: null } }]))
  })
  it('member mueve pero no elimina ni cambia el acceso del agente', async () => {
    usuario = { role: 'member' }
    abrir()
    expect(await screen.findByRole('button', { name: /Mover/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Eliminar/ })).toBeNull()
    cleanup(); abrir('agente')
    expect((await screen.findByRole('switch', { name: /clientes/ }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('clientes nace apagado para el agente y el dueño lo activa', async () => {
    abrir('agente')
    const sw = await screen.findByRole('switch', { name: /clientes/ })
    expect(sw.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(sw)
    await waitFor(() => expect(sw.getAttribute('aria-checked')).toBe('true'))
    expect(llamadas[0]).toEqual({ ruta: '/gestion/config', method: 'PATCH', body: { clientes_agente: true } })
  })
  it('«ver como» sin permiso no ofrece escribir', async () => {
    usuario = { role: 'owner', impersonado_por: 'g@x.test' }
    abrir()
    expect(await screen.findByText('Martillo')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Mover|Nuevo|Editar/ })).toBeNull()
  })
})

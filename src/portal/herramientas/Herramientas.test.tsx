// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Herramienta } from '../../lib/tipos'

let usuario: Record<string, unknown> = {}
vi.mock('../../lib/auth', () => ({ useAuth: () => ({ usuario }) }))
let respuestas: Record<string, unknown> = {}
vi.mock('../../lib/api', async (original) => {
  const real = await original<typeof import('../../lib/api')>()
  return { ...real, api: async (ruta: string) => {
    if (!(ruta in respuestas)) throw new real.ApiError(403, 'No disponible')
    return structuredClone(respuestas[ruta])
  } }
})
vi.mock('./ConsumoCreditos', () => ({ ConsumoCreditos: () => <p>Consumo de créditos</p> }))

import { categoriaDe, estadoDe } from './categorias'
import Herramientas from './Herramientas'

const h = (tool_key: string, tool_type: string, extra: Partial<Herramienta> = {}): Herramienta => ({
  tool_key, tool_type, display_name: tool_key, description: 'desc', is_enabled: true, last_verified_at: null,
  nombre_documento: null, url_original: null, gestionada: false, ...extra,
})
const CITA = h('crear_reserva', 'http_post_json', { gestionada: true, display_name: 'Agendar cita' })
const PRECIOS = h('precios', 'google_sheets', { display_name: 'Lista de precios' })
const fila = (x: Herramienta) => ({ tool_key: x.tool_key, tool_type: x.tool_type, display_name: x.display_name, activa: false, permitida_por_plan: true })

const abrir = (url = '/portal/herramientas') => render(<MemoryRouter initialEntries={[url]}><Herramientas /></MemoryRouter>)

beforeEach(() => {
  usuario = { role: 'owner' }
  respuestas = {
    '/herramientas': [CITA, PRECIOS],
    '/herramientas/info': { correo_servicio: 'lector@ejemplo.test' },
    '/herramientas/db-externa/info': { disponible: true, incluida_en_plan: false, ip_salida: null, conexiones_usadas: 0 },
    '/herramientas/archivos': { disponible: true, incluida_en_plan: true, maximo: 5, archivos: [] },
    '/canales/whatsapp/numeros': { numeros: [] },
    '/herramientas/social': [fila(CITA), fila(PRECIOS)],
  }
})
afterEach(cleanup)

describe('categorías', () => {
  it('agrupa cada herramienta por lo que hace y nunca deja una sin categoría', () => {
    expect(categoriaDe(CITA)).toBe('calendario')
    expect(categoriaDe(PRECIOS)).toBe('documentos')
    expect(categoriaDe(h('d', 'google_docs'))).toBe('documentos')
    expect(categoriaDe(h('b', 'db_externa'))).toBe('bases')
    expect(categoriaDe(h('generar_cobro_connect', 'http_post_json'))).toBe('cobros')
    expect(categoriaDe(h('x', 'tipo_nuevo'))).toBe('otras')
  })
  it('resume el estado', () => {
    expect(estadoDe([]).texto).toBe('Sin conectar')
    expect(estadoDe([PRECIOS]).texto).toBe('1 activa')
    expect(estadoDe([PRECIOS, { ...CITA, is_enabled: false }]).texto).toBe('1 de 2 activas')
    expect(estadoDe([{ ...PRECIOS, is_enabled: false }]).texto).toBe('Pausada')
    expect(estadoDe([h('b', 'db_externa', { estado: 'requiere_atencion' })]).tono).toBe('aviso')
  })
})

describe('Herramientas', () => {
  it('la portada muestra categorías y el consumo aparte, sin listar herramientas', async () => {
    abrir()
    expect(await screen.findByRole('link', { name: /Bases de datos.*No incluida en tu plan/ })).toBeTruthy()
    expect(await screen.findByRole('link', { name: /Calendario.*1 activa/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Archivos.*0 de 5/ })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Formularios|Cobros|Otras/ })).toBeNull()
    expect(screen.queryByText('Lista de precios')).toBeNull()
    expect(screen.getByText('Consumo de créditos')).toBeTruthy()
  })
  it('una categoría muestra solo lo suyo, también en la activación por número, y se puede volver', async () => {
    abrir()
    fireEvent.click(await screen.findByRole('link', { name: /Calendario/ }))
    expect(await screen.findByRole('switch', { name: /Agendar cita/ })).toBeTruthy()
    expect(screen.queryByText('Lista de precios')).toBeNull()
    expect(screen.queryByText('Consumo de créditos')).toBeNull()
    expect(screen.queryByRole('button', { name: /Conectar Sheet/ })).toBeNull()
    fireEvent.click(screen.getByRole('link', { name: 'Todas las herramientas' }))
    expect(await screen.findByRole('link', { name: /Hojas y documentos/ })).toBeTruthy()
  })
  it('conectar un Sheet está dentro de Hojas y documentos', async () => {
    abrir('/portal/herramientas?categoria=documentos')
    expect(await screen.findByText('lector@ejemplo.test')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Conectar Sheet/ })).toBeTruthy()
  })
  it('member no ve acciones de alta ni el consumo', async () => {
    usuario = { role: 'member' }
    abrir('/portal/herramientas?categoria=documentos')
    expect(await screen.findAllByText('Lista de precios')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Conectar/ })).toBeNull()
  })
  it('una categoría inexistente o no disponible deja la portada', async () => {
    abrir('/portal/herramientas?categoria=cobros')
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Herramientas'))
  })
})

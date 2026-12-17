// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TikTokEstadoConPlan, TikTokSesion } from '../../lib/tipos'

let usuario: Record<string, unknown> = {}
vi.mock('../../lib/auth', () => ({ useAuth: () => ({ usuario }) }))

interface Llamada { ruta: string; opciones: Record<string, unknown> | undefined }
const llamadas: Llamada[] = []
/** Respuestas por «MÉTODO ruta»; un Error se lanza tal cual. Sin entrada = fallo (la prueba no esperaba esa llamada). */
let respuestas: Record<string, unknown> = {}
vi.mock('../../lib/api', async (original) => ({
  ...(await original<typeof import('../../lib/api')>()),
  api: async (ruta: string, opciones?: Record<string, unknown>) => {
    llamadas.push({ ruta, opciones })
    const clave = `${(opciones?.method as string | undefined) ?? 'GET'} ${ruta}`
    if (!(clave in respuestas)) throw new Error(`Llamada inesperada: ${clave}`)
    const r = respuestas[clave]
    if (r instanceof Error) throw r
    if (typeof r === 'function') return (r as () => unknown)()
    return structuredClone(r)
  },
}))

import { ApiError } from '../../lib/api'
import { TarjetaTikTok } from './TarjetaTikTok'

/** Copiado a mano del texto aprobado (RF-25): si alguien lo retoca en textos.ts, este test falla. */
const AVISO_LITERAL = 'Los mensajes directos de TikTok están en proceso de implementación. Te avisaremos cuando comiencen a funcionar.'

const CUENTA = { nombre_visible: 'Tienda Ana', agente_activo: false, vinculada_en: '2026-12-01T10:00:00Z', webhook_registrado: true }
const BASE: TikTokEstadoConPlan = {
  incluido_en_plan: true, disponible: true, estado: 'sin_vincular', motivo_atencion: null, cuenta: null, sesion: null,
  mensajes_directos: 'pendiente_aprobacion', responder_a_respuestas: false, max_caracteres_respuesta: 150,
}
const estado = (extra: Partial<TikTokEstadoConPlan> = {}): TikTokEstadoConPlan => ({ ...BASE, ...extra })
const vinculada = (extra: Partial<TikTokEstadoConPlan> = {}) => estado({ estado: 'vinculada', cuenta: CUENTA, ...extra })
const sesion = (extra: Partial<TikTokSesion>): TikTokSesion => ({ estado: 'pendiente', resultado: null, codigo: null, mensaje: null, ...extra })

function pintar(url = '/portal/canales') {
  return render(<MemoryRouter initialEntries={[url]}><TarjetaTikTok /></MemoryRouter>)
}
const llamo = (metodo: string, ruta: string) => llamadas.some((l) => l.ruta === ruta && ((l.opciones?.method as string | undefined) ?? 'GET') === metodo)
const botones = () => screen.queryAllByRole('button').map((b) => b.textContent ?? '')

beforeEach(() => { usuario = { role: 'owner' }; respuestas = {}; llamadas.length = 0 })
afterEach(() => { cleanup(); vi.useRealTimers() })

describe('aviso de mensajes directos (RF-25)', () => {
  it('coincide letra por letra con el texto aprobado', async () => {
    respuestas['GET /tiktok/estado'] = estado()
    pintar()
    const aviso = await screen.findByText(AVISO_LITERAL)
    expect(aviso.textContent).toBe(AVISO_LITERAL)
  })

  it('se ve con la cuenta vinculada y sin vincular', async () => {
    respuestas['GET /tiktok/estado'] = vinculada()
    pintar()
    expect(await screen.findByText(AVISO_LITERAL)).toBeTruthy()
    cleanup()
    respuestas['GET /tiktok/estado'] = estado()
    pintar()
    expect(await screen.findByText(AVISO_LITERAL)).toBeTruthy()
  })

  it('no se puede cerrar y no trae enlace, botón, acción de DM ni fecha', async () => {
    respuestas['GET /tiktok/estado'] = estado()
    pintar()
    const caja = (await screen.findByText(AVISO_LITERAL)).closest('p') as HTMLElement
    expect(caja.querySelector('button, a, [role="button"], input')).toBeNull()
    expect(caja.textContent).not.toMatch(/\d{4}|\d{1,2}\/\d{1,2}/)
    expect(screen.queryByRole('button', { name: /cerrar|descartar/i })).toBeNull()
    expect(screen.queryByText(/enviar mensaje directo|responder mensaje/i)).toBeNull()
  })

  it('desaparece cuando los mensajes directos están activos', async () => {
    respuestas['GET /tiktok/estado'] = estado({ mensajes_directos: 'activos' })
    pintar()
    await screen.findByText(/Todavía no has vinculado/)
    expect(screen.queryByText(AVISO_LITERAL)).toBeNull()
  })

  it('sin la familia en el plan no se muestra', async () => {
    respuestas['GET /tiktok/estado'] = { incluido_en_plan: false, disponible: true }
    pintar()
    await screen.findByText(/función no incluida en tu plan/i)
    expect(screen.queryByText(AVISO_LITERAL)).toBeNull()
  })
})

describe('sin la familia', () => {
  it('invita a mejorar el plan con enlace a Suscripción y sin botón de vincular', async () => {
    respuestas['GET /tiktok/estado'] = { incluido_en_plan: false, disponible: true }
    pintar()
    await screen.findByText(/función no incluida en tu plan/i)
    const enlace = screen.getByRole('link', { name: /mejorar plan/i })
    expect(enlace.getAttribute('href')).toBe('/portal/cuenta?vista=suscripcion')
    expect(screen.queryByRole('button', { name: /vincular/i })).toBeNull()
  })
})

describe('estados de la cuenta', () => {
  it('sin vincular: el owner ve Vincular y el estado', async () => {
    respuestas['GET /tiktok/estado'] = estado()
    pintar()
    expect(await screen.findByText('sin vincular')).toBeTruthy()
    const boton = screen.getByRole('button', { name: /vincular cuenta de tiktok/i }) as HTMLButtonElement
    expect(boton.disabled).toBe(false)
  })

  it('pendiente: explica que se espera la autorización', async () => {
    respuestas['GET /tiktok/estado'] = estado({ estado: 'pendiente', sesion: sesion({ estado: 'pendiente' }) })
    pintar()
    expect(await screen.findByText(/esperando la autorización de TikTok/)).toBeTruthy()
  })

  it('vinculada: muestra el nombre visible de la cuenta', async () => {
    respuestas['GET /tiktok/estado'] = vinculada()
    pintar()
    expect(await screen.findByText('Tienda Ana')).toBeTruthy()
    expect(screen.getByText('vinculada')).toBeTruthy()
  })

  it('requiere atención: motivo y acción en español (autorización revocada → volver a vincular)', async () => {
    respuestas['GET /tiktok/estado'] = estado({ estado: 'requiere_atencion', motivo_atencion: 'autorizacion_revocada', cuenta: CUENTA })
    pintar()
    expect(await screen.findByText(/dejó de aceptar la conexión de tu cuenta/)).toBeTruthy()
    expect(screen.getByText('requiere atención')).toBeTruthy()
    expect(screen.getByRole('button', { name: /volver a vincular/i })).toBeTruthy()
  })

  it('requiere atención por webhook: ofrece reintentar el registro', async () => {
    respuestas['GET /tiktok/estado'] = estado({
      estado: 'requiere_atencion', motivo_atencion: 'webhook_no_registrado', cuenta: { ...CUENTA, webhook_registrado: false },
    })
    pintar()
    expect(await screen.findByText(/No se pudo registrar el aviso de comentarios nuevos/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /reintentar registro/i })).toBeTruthy()
  })

  it('un motivo desconocido cae a un texto genérico en español', async () => {
    respuestas['GET /tiktok/estado'] = estado({ estado: 'requiere_atencion', motivo_atencion: 'algo_nuevo', cuenta: CUENTA })
    pintar()
    expect(await screen.findByText('Tu cuenta de TikTok necesita atención.')).toBeTruthy()
  })

  it('no disponible: Vincular queda deshabilitado con el motivo', async () => {
    respuestas['GET /tiktok/estado'] = estado({ disponible: false })
    pintar()
    expect(await screen.findByText('no disponible')).toBeTruthy()
    const boton = screen.getByRole('button', { name: /vincular cuenta de tiktok/i }) as HTMLButtonElement
    expect(boton.disabled).toBe(true)
    expect(screen.getByText(/TikTok no está disponible por ahora/)).toBeTruthy()
  })

  it('un fallo al cargar el estado se dice en español con opción de reintentar', async () => {
    respuestas['GET /tiktok/estado'] = new ApiError(500, 'El servidor tuvo un problema. Inténtalo de nuevo en un momento.')
    pintar()
    expect(await screen.findByText(/El servidor tuvo un problema/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /actualizar/i })).toBeTruthy()
  })
})

describe('acciones por rol', () => {
  it('owner con cuenta: Desconectar, Reintentar registro, interruptor, y el costo de 1 crédito con el nombre de la cuenta', async () => {
    respuestas['GET /tiktok/estado'] = vinculada()
    pintar()
    await screen.findByText('Tienda Ana')
    expect(screen.getByRole('button', { name: /^desconectar/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /reintentar registro/i })).toBeTruthy()
    const interruptor = screen.getByRole('switch')
    expect(interruptor.getAttribute('aria-checked')).toBe('false')
    expect(screen.getByText(/cuesta 1 crédito y se publica con el nombre de la cuenta «Tienda Ana»/)).toBeTruthy()
    expect(screen.getByRole('link', { name: /ver comentarios/i }).getAttribute('href')).toBe('/portal/tiktok')
    // Con cuenta activa no se ofrece borrar (la API respondería 409).
    expect(screen.queryByRole('button', { name: /borrar datos de tiktok/i })).toBeNull()
  })

  it('el interruptor llama a PUT /tiktok/agente y refleja el valor devuelto', async () => {
    respuestas['GET /tiktok/estado'] = vinculada()
    respuestas['PUT /tiktok/agente'] = { agente_activo: true }
    pintar()
    await screen.findByText('Tienda Ana')
    fireEvent.click(screen.getByRole('switch'))
    await waitFor(() => expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true'))
    const put = llamadas.find((l) => l.opciones?.method === 'PUT')
    expect(put?.ruta).toBe('/tiktok/agente')
    expect(put?.opciones?.body).toEqual({ activo: true })
  })

  it('si falla el interruptor vuelve a su valor y se avisa', async () => {
    respuestas['GET /tiktok/estado'] = vinculada()
    respuestas['PUT /tiktok/agente'] = new ApiError(409, 'Primero vincula tu cuenta de TikTok.')
    pintar()
    await screen.findByText('Tienda Ana')
    fireEvent.click(screen.getByRole('switch'))
    expect(await screen.findByText('Primero vincula tu cuenta de TikTok.')).toBeTruthy()
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false')
  })

  it('Reintentar registro llama a POST /tiktok/webhook/reintentar', async () => {
    respuestas['GET /tiktok/estado'] = vinculada()
    respuestas['POST /tiktok/webhook/reintentar'] = vinculada()
    pintar()
    await screen.findByText('Tienda Ana')
    fireEvent.click(screen.getByRole('button', { name: /reintentar registro/i }))
    await waitFor(() => expect(llamo('POST', '/tiktok/webhook/reintentar')).toBe(true))
  })

  it('Desconectar avisa de revocar el acceso en TikTok y solo actúa al confirmar', async () => {
    respuestas['GET /tiktok/estado'] = vinculada()
    respuestas['POST /tiktok/desconectar'] = { desconectada: true, mensaje: 'Dejamos de aceptar eventos de esa cuenta de TikTok.' }
    pintar()
    await screen.findByText('Tienda Ana')
    fireEvent.click(screen.getByRole('button', { name: /^desconectar/i }))
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).getByText(/revócalo también en la configuración de TikTok/)).toBeTruthy()
    expect(llamo('POST', '/tiktok/desconectar')).toBe(false)
    respuestas['GET /tiktok/estado'] = estado()
    fireEvent.click(within(dialogo).getByRole('button', { name: /^desconectar/i }))
    await waitFor(() => expect(llamo('POST', '/tiktok/desconectar')).toBe(true))
    expect(await screen.findByText(/Dejamos de aceptar eventos de esa cuenta de TikTok/)).toBeTruthy()
  })

  it('Vincular llama a POST /tiktok/vincular sin cuerpo y va a la dirección https que devuelve el servidor', async () => {
    respuestas['GET /tiktok/estado'] = estado()
    respuestas['POST /tiktok/vincular'] = { auth_url: 'https://www.tiktok.com/auth?state=abc' }
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    pintar()
    fireEvent.click(await screen.findByRole('button', { name: /vincular cuenta de tiktok/i }))
    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://www.tiktok.com/auth?state=abc'))
    expect(llamadas.find((l) => l.ruta === '/tiktok/vincular')?.opciones).toEqual({ method: 'POST' })
  })

  it('no navega si la dirección devuelta no es https', async () => {
    respuestas['GET /tiktok/estado'] = estado()
    respuestas['POST /tiktok/vincular'] = { auth_url: 'javascript:alert(1)' }
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    pintar()
    fireEvent.click(await screen.findByRole('button', { name: /vincular cuenta de tiktok/i }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(assign).not.toHaveBeenCalled()
  })

  it('sin cuenta activa el owner ve «Borrar datos de TikTok» y pide confirmación explícita', async () => {
    respuestas['GET /tiktok/estado'] = estado()
    respuestas['DELETE /tiktok/datos'] = { borrado: true, conteos: { comentarios: 3 } }
    pintar()
    fireEvent.click(await screen.findByRole('button', { name: /borrar datos de tiktok/i }))
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).getByText(/No se puede deshacer/)).toBeTruthy()
    expect(llamo('DELETE', '/tiktok/datos')).toBe(false)
    fireEvent.click(within(dialogo).getByRole('button', { name: /cancelar/i }))
    expect(llamo('DELETE', '/tiktok/datos')).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: /borrar datos de tiktok/i }))
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /sí, borrar los datos/i }))
    await waitFor(() => expect(llamo('DELETE', '/tiktok/datos')).toBe(true))
    expect(await screen.findByText('Datos de TikTok borrados.')).toBeTruthy()
  })

  it('member: solo estado y «Ver comentarios», sin ninguna acción de configuración', async () => {
    usuario = { role: 'member' }
    respuestas['GET /tiktok/estado'] = vinculada()
    pintar()
    await screen.findByText('Tienda Ana')
    expect(screen.getByRole('link', { name: /ver comentarios/i })).toBeTruthy()
    expect(screen.queryByRole('switch')).toBeNull()
    expect(botones().filter((t) => /vincular|desconectar|reintentar|borrar/i.test(t))).toEqual([])
  })

  it('member sin cuenta: sin Vincular ni Borrar datos', async () => {
    usuario = { role: 'member' }
    respuestas['GET /tiktok/estado'] = estado()
    pintar()
    await screen.findByText(/Todavía no has vinculado/)
    expect(botones().filter((t) => /vincular|borrar/i.test(t))).toEqual([])
    expect(screen.queryByRole('link', { name: /ver comentarios/i })).toBeNull()
  })

  it('«ver como» sin concesión de escritura: ninguna acción que cambie algo', async () => {
    usuario = { role: 'owner', impersonado_por: 'gerente@x.com' }
    respuestas['GET /tiktok/estado'] = vinculada()
    pintar()
    await screen.findByText('Tienda Ana')
    expect(botones().filter((t) => /vincular|desconectar|reintentar|borrar/i.test(t))).toEqual([])
    expect((screen.queryByRole('switch') as HTMLButtonElement | null)?.disabled ?? true).toBe(true)
  })

  it('«ver como» con concesión vigente sí puede configurar', async () => {
    usuario = { role: 'owner', impersonado_por: 'gerente@x.com', impersonacion_escritura_hasta: new Date(Date.now() + 600_000).toISOString() }
    respuestas['GET /tiktok/estado'] = vinculada()
    pintar()
    await screen.findByText('Tienda Ana')
    expect(screen.getByRole('button', { name: /^desconectar/i })).toBeTruthy()
  })

  it('«ver como» sin concesión y sin cuenta: tampoco Vincular ni Borrar datos', async () => {
    usuario = { role: 'owner', impersonado_por: 'gerente@x.com' }
    respuestas['GET /tiktok/estado'] = estado()
    pintar()
    await screen.findByText(/Todavía no has vinculado/)
    expect(botones().filter((t) => /vincular|borrar/i.test(t))).toEqual([])
  })
})

describe('retorno de TikTok (?tiktok=retorno)', () => {
  const CONFIRMAR = 'POST /tiktok/confirmar'

  beforeEach(() => { respuestas['GET /tiktok/estado'] = estado() })

  it('llama a confirmar SIN cuerpo ni query aunque la URL traiga account_id y state', async () => {
    respuestas[CONFIRMAR] = estado({ estado: 'vinculada', cuenta: CUENTA, sesion: sesion({ estado: 'completada', resultado: 'vinculada' }) })
    pintar('/portal/canales?tiktok=retorno&account_id=x&state=y')
    await screen.findByText(/Cuenta de TikTok vinculada/)
    const confirmar = llamadas.filter((l) => l.ruta.startsWith('/tiktok/confirmar'))
    expect(confirmar).toHaveLength(1)
    expect(confirmar[0].ruta).toBe('/tiktok/confirmar')
    expect(confirmar[0].opciones).toEqual({ method: 'POST' })
    expect(JSON.stringify(llamadas)).not.toMatch(/account_id|state=/)
  })

  it('sin ?tiktok=retorno no llama a confirmar', async () => {
    pintar('/portal/canales?account_id=x&state=y')
    await screen.findByText(/Todavía no has vinculado/)
    expect(llamadas.some((l) => l.ruta === '/tiktok/confirmar')).toBe(false)
  })

  it('un member que llega con el retorno no llama a confirmar (la API lo rechazaría)', async () => {
    usuario = { role: 'member' }
    pintar('/portal/canales?tiktok=retorno')
    await screen.findByText(/Todavía no has vinculado/)
    expect(llamadas.some((l) => l.ruta === '/tiktok/confirmar')).toBe(false)
  })

  it('«ya estaba vinculada»', async () => {
    respuestas[CONFIRMAR] = vinculada({ sesion: sesion({ estado: 'completada', resultado: 'propio', codigo: 'cuenta_tiktok_ya_vinculada' }) })
    pintar('/portal/canales?tiktok=retorno')
    expect(await screen.findByText(/ya estaba vinculada a tu negocio/)).toBeTruthy()
  })

  it.each([
    ['cuenta_tiktok_no_encontrada', /No se pudo vincular esa cuenta de TikTok\. Revisa/],
    ['tiktok_cuenta_no_confirmada', /No pudimos confirmar tu cuenta de TikTok/],
  ])('«no se pudo vincular esa cuenta» con el mensaje de %s y Reintentar', async (codigo, mensaje) => {
    respuestas[CONFIRMAR] = estado({ sesion: sesion({ estado: 'fallida', codigo }) })
    pintar('/portal/canales?tiktok=retorno')
    expect(await screen.findByText('No se pudo vincular esa cuenta de TikTok.')).toBeTruthy()
    expect(screen.getByText(mensaje)).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /reintentar/i }).length).toBeGreaterThan(0)
  })

  it.each([
    ['cancelada', 'tiktok_autorizacion_cancelada'],
    ['expirada', 'tiktok_sesion_expirada'],
  ] as const)('«cancelada/expirada» (%s) con Reintentar', async (estadoSesion, codigo) => {
    respuestas[CONFIRMAR] = estado({ sesion: sesion({ estado: estadoSesion, codigo }) })
    pintar('/portal/canales?tiktok=retorno')
    expect(await screen.findByText(/se canceló o expiró/)).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /reintentar/i }).length).toBeGreaterThan(0)
  })

  it.each([
    [409, 'cuenta_tiktok_no_encontrada', /No se pudo vincular esa cuenta de TikTok\. Revisa/],
    [409, 'cuenta_tiktok_ya_vinculada', /ya estaba vinculada a tu negocio/],
    [409, 'tiktok_cuenta_no_confirmada', /No pudimos confirmar tu cuenta/],
    [429, 'demasiados_intentos', /demasiados intentos/],
    [503, 'tiktok_no_configurado', /TikTok no está disponible por ahora/],
  ])('el error %i con código %s tiene su mensaje en español', async (status, codigo, mensaje) => {
    respuestas[CONFIRMAR] = new ApiError(status, 'texto del servidor', undefined, codigo)
    pintar('/portal/canales?tiktok=retorno')
    const alerta = await screen.findAllByText(mensaje)
    expect(alerta.length).toBeGreaterThan(0)
  })

  it('un error sin código muestra el mensaje del servidor', async () => {
    respuestas[CONFIRMAR] = new ApiError(502, 'No pudimos iniciar la vinculación con TikTok. Inténtalo de nuevo en unos minutos.')
    pintar('/portal/canales?tiktok=retorno')
    expect(await screen.findByText(/No pudimos iniciar la vinculación/)).toBeTruthy()
  })

  it('mientras sigue pendiente dice «terminando de vincular», sondea cada 3 s y se detiene con tope', async () => {
    vi.useFakeTimers()
    respuestas[CONFIRMAR] = estado({ estado: 'pendiente', sesion: sesion({ estado: 'pendiente' }) })
    pintar('/portal/canales?tiktok=retorno')
    const confirmaciones = () => llamadas.filter((l) => l.ruta === '/tiktok/confirmar').length
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    expect(screen.getByText(/terminando de vincular/)).toBeTruthy()
    expect(confirmaciones()).toBe(1)
    await act(async () => { await vi.advanceTimersByTimeAsync(3_000) })
    expect(confirmaciones()).toBe(2)
    await act(async () => { await vi.advanceTimersByTimeAsync(120_000) })
    const total = confirmaciones()
    expect(total).toBeGreaterThan(5)
    expect(total).toBeLessThanOrEqual(32)
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000) })
    expect(confirmaciones()).toBe(total)
    expect(screen.getByText(/No recibimos la confirmación de TikTok/)).toBeTruthy()
  })

  it('termina de sondear cuando la vinculación se completa', async () => {
    vi.useFakeTimers()
    let n = 0
    respuestas[CONFIRMAR] = () => (++n < 2
      ? estado({ estado: 'pendiente', sesion: sesion({ estado: 'pendiente' }) })
      : vinculada({ sesion: sesion({ estado: 'completada', resultado: 'vinculada' }) }))
    pintar('/portal/canales?tiktok=retorno')
    await act(async () => { await vi.advanceTimersByTimeAsync(3_000) })
    expect(screen.getByText(/Cuenta de TikTok vinculada/)).toBeTruthy()
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000) })
    expect(n).toBe(2)
  })
})

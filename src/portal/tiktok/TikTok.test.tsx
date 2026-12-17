// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TikTokEstado, TikTokEstadoConPlan } from '../../lib/tipos'
import type { TikTokComentario, TikTokPaginaHilo, TikTokPaginaVideos, TikTokRespuesta, TikTokVideo } from './hilo'

let usuario: Record<string, unknown> = {}
vi.mock('../../lib/auth', () => ({ useAuth: () => ({ usuario }) }))

const manejadores = new Map<string, (d: unknown) => void>()
vi.mock('../../lib/tiempoReal', () => ({
  useEvento: (evento: string, fn: (d: unknown) => void) => { manejadores.set(evento, fn) },
}))
const emitir = (evento: string, datos: { video_id: string; comment_id: string }) => act(() => { manejadores.get(evento)?.(datos) })

interface Llamada { ruta: string; opciones: Record<string, unknown> | undefined }
const llamadas: Llamada[] = []
/** Respuestas por «MÉTODO ruta»; un Error se lanza; una función se ejecuta (puede devolver una promesa). */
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
import TikTok, { ESPERA_EVENTOS_MS } from './TikTok'

const CUENTA = { nombre_visible: 'Tienda Ana', agente_activo: false, vinculada_en: '2026-12-01T10:00:00Z', webhook_registrado: true }
const ESTADO: TikTokEstadoConPlan = {
  incluido_en_plan: true, disponible: true, estado: 'vinculada', motivo_atencion: null, cuenta: CUENTA, sesion: null,
  mensajes_directos: 'pendiente_aprobacion', responder_a_respuestas: false, max_caracteres_respuesta: 150,
}
const estado = (extra: Partial<TikTokEstadoConPlan> = {}): TikTokEstado => ({ ...ESTADO, ...extra })

const video = (id: string, extra: Partial<TikTokVideo> = {}): TikTokVideo => ({
  video_id: id, titulo: `Video ${id}`, fecha: '2026-12-02T10:00:00Z', enlace_https: 'https://www.tiktok.com/@t/video/' + id,
  portada_url: null, total_recibidos: 4, sin_responder: 2, ...extra,
})
const paginaVideos = (videos: TikTokVideo[], extra: Partial<TikTokPaginaVideos> = {}): TikTokPaginaVideos => ({
  videos, cursor: null, has_more: false, desactualizado: false, aviso: null, ...extra,
})
const resp = (id: string, extra: Partial<TikTokRespuesta> = {}): TikTokRespuesta => ({
  comment_id: id, texto: `respuesta ${id}`, autor_nombre: 'Tercero', creado_tiktok: '2026-12-02T12:00:00Z', like_count: 0,
  reply_count: 0, oculto: false, origen: 'tiktok', respuestas: [], ...extra,
})
const com = (id: string, extra: Partial<TikTokComentario> = {}): TikTokComentario => ({
  comment_id: id, video_id: 'v1', texto: `comentario ${id}`, autor_nombre: 'Luis', creado_tiktok: '2026-12-02T10:00:00Z',
  like_count: 3, reply_count: 0, oculto: false, respondido_por: 'ninguno', respuestas: [], tiene_mas_respuestas: false,
  decision: null, ...extra,
})
const hilo = (comentarios: TikTokComentario[], extra: Partial<TikTokPaginaHilo> = {}, video_id = 'v1'): TikTokPaginaHilo => ({
  video_id, comentarios, cursor: null, has_more: false, desactualizado: false, aviso: null, ...extra,
})

function pintar(url = '/portal/tiktok') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/portal/tiktok" element={<TikTok />} />
        <Route path="/portal" element={<p>INICIO DEL PORTAL</p>} />
      </Routes>
    </MemoryRouter>,
  )
}
const cuantas = (metodo: string, ruta: string) =>
  llamadas.filter((l) => l.ruta === ruta && ((l.opciones?.method as string | undefined) ?? 'GET') === metodo).length
const abrirVideo = async (id = 'v1') => {
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(`Video ${id}`) }))
  return screen.findByRole('region', { name: 'Comentarios del video' })
}
/** Escenario base: cuenta vinculada, un video (v1) y un hilo. */
function escenario(comentarios: TikTokComentario[], est: TikTokEstado = estado(), videos: TikTokVideo[] = [video('v1')]) {
  respuestas['GET /tiktok/estado'] = est
  respuestas['GET /tiktok/videos'] = paginaVideos(videos)
  respuestas['GET /tiktok/videos/v1/comentarios'] = hilo(comentarios)
}

beforeEach(() => { usuario = { role: 'owner' }; respuestas = {}; llamadas.length = 0; manejadores.clear() })
afterEach(() => { cleanup(); vi.useRealTimers() })

describe('acceso a la vista (RF-27 CA1, CA3, CA4)', () => {
  it.each(['vendedor', 'proveedor'])('el rol %s va al inicio del portal y no pide nada', async (role) => {
    usuario = { role }
    pintar()
    expect(await screen.findByText('INICIO DEL PORTAL')).toBeTruthy()
    expect(llamadas).toHaveLength(0)
  })

  it('sin la familia muestra «no incluido en tu plan» con enlace a Suscripción y no pide ningún dato', async () => {
    respuestas['GET /tiktok/estado'] = { incluido_en_plan: false, disponible: true }
    pintar()
    expect(await screen.findByText(/función no incluida en tu plan/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: /mejorar plan/i }).getAttribute('href')).toBe('/portal/cuenta?vista=suscripcion')
    expect(screen.queryByRole('button', { name: /probar agente/i })).toBeNull()
    expect(llamadas.map((l) => l.ruta)).toEqual(['/tiktok/estado'])
  })

  it('sin cuenta muestra «TikTok sin vincular» con enlace a Canales y no pide videos', async () => {
    respuestas['GET /tiktok/estado'] = estado({ estado: 'sin_vincular', cuenta: null })
    pintar()
    expect(await screen.findByText('TikTok sin vincular')).toBeTruthy()
    expect(screen.getByRole('link', { name: /ir a canales/i }).getAttribute('href')).toBe('/portal/canales')
    expect(llamadas.some((l) => l.ruta === '/tiktok/videos')).toBe(false)
  })

  it('con atención requerida muestra el banner con el motivo en español y sigue mostrando los videos', async () => {
    escenario([], estado({ estado: 'requiere_atencion', motivo_atencion: 'autorizacion_revocada' }))
    pintar()
    expect((await screen.findAllByRole('alert')).some((a) => /dejó de aceptar la conexión/.test(a.textContent ?? ''))).toBe(true)
    expect(await screen.findByRole('button', { name: /Video v1/ })).toBeTruthy()
  })

  it('si el estado falla muestra el error con Reintentar', async () => {
    respuestas['GET /tiktok/estado'] = new ApiError(502, 'TikTok no responde por ahora')
    pintar()
    expect(await screen.findByText('TikTok no responde por ahora')).toBeTruthy()
    respuestas['GET /tiktok/estado'] = { incluido_en_plan: false, disponible: true }
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText(/función no incluida en tu plan/i)).toBeTruthy()
  })
})

describe('lista de videos (RF-12, RF-27 CA4)', () => {
  it('muestra el estado de carga mientras llegan los videos', async () => {
    respuestas['GET /tiktok/estado'] = estado()
    respuestas['GET /tiktok/videos'] = () => new Promise(() => {})
    pintar()
    expect(await screen.findByText('Cargando videos…')).toBeTruthy()
  })

  it('muestra el estado vacío', async () => {
    respuestas['GET /tiktok/estado'] = estado()
    respuestas['GET /tiktok/videos'] = paginaVideos([])
    pintar()
    expect(await screen.findByText(/todavía no hay videos/i)).toBeTruthy()
  })

  it('muestra el error con Reintentar y se recupera', async () => {
    respuestas['GET /tiktok/estado'] = estado()
    respuestas['GET /tiktok/videos'] = new ApiError(502, 'TikTok no responde por ahora')
    pintar()
    expect(await screen.findByText('TikTok no responde por ahora')).toBeTruthy()
    respuestas['GET /tiktok/videos'] = paginaVideos([video('v1')])
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('button', { name: /Video v1/ })).toBeTruthy()
  })

  it('cada video muestra los «recibidos en OperativAI» y los «sin responder»', async () => {
    escenario([], estado(), [video('v1', { total_recibidos: 7, sin_responder: 3 })])
    pintar()
    const boton = await screen.findByRole('button', { name: /Video v1/ })
    expect(boton.textContent).toMatch(/7 recibidos en OperativAI/)
    expect(boton.textContent).toMatch(/3 sin responder/)
  })

  it('el enlace de compartir solo está activo si es https', async () => {
    escenario([], estado(), [
      video('v1', { enlace_https: 'https://www.tiktok.com/@t/video/1' }),
      video('v2', { enlace_https: 'http://www.tiktok.com/@t/video/2' }),
      video('v3', { enlace_https: 'javascript:alert(1)' }),
    ])
    pintar()
    await screen.findByRole('button', { name: /Video v1/ })
    const enlaces = screen.getAllByRole('link', { name: /abrir en tiktok/i })
    expect(enlaces).toHaveLength(1)
    expect(enlaces[0].getAttribute('href')).toBe('https://www.tiktok.com/@t/video/1')
    expect(enlaces[0].getAttribute('rel')).toMatch(/noopener/)
  })

  it('«Ver más videos» pide la página siguiente con el cursor y la añade', async () => {
    respuestas['GET /tiktok/estado'] = estado()
    respuestas['GET /tiktok/videos'] = paginaVideos([video('v1')], { cursor: 'c 1', has_more: true })
    respuestas['GET /tiktok/videos?cursor=c%201'] = paginaVideos([video('v2')])
    pintar()
    fireEvent.click(await screen.findByRole('button', { name: /ver más videos/i }))
    expect(await screen.findByRole('button', { name: /Video v2/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Video v1/ })).toBeTruthy()
  })

  it('con datos guardados avisa de que pueden estar desactualizados', async () => {
    respuestas['GET /tiktok/estado'] = estado()
    respuestas['GET /tiktok/videos'] = paginaVideos([video('v1')], { desactualizado: true, aviso: 'TikTok no responde por ahora' })
    pintar()
    expect(await screen.findByText(/datos guardados/i)).toBeTruthy()
  })
})

describe('permisos por rol (RF-27 CA6, CA7)', () => {
  const textoProhibido = () => {
    expect(screen.queryByRole('button', { name: /probar agente/i })).toBeNull()
    expect(screen.queryByRole('switch')).toBeNull()
    expect(screen.queryByText(/vincular cuenta/i)).toBeNull()
    expect(screen.queryByText(/desconectar/i)).toBeNull()
  }

  it('member responde y oculta, pero no ve «Probar agente», interruptor, Vincular ni Desconectar', async () => {
    usuario = { role: 'member' }
    escenario([com('c1')])
    pintar()
    const zona = await abrirVideo()
    await within(zona).findByText('comentario c1')
    expect(within(zona).getByRole('button', { name: 'Responder' })).toBeTruthy()
    expect(within(zona).getByRole('button', { name: 'Ocultar' })).toBeTruthy()
    textoProhibido()
  })

  it('owner ve Responder, Ocultar y «Probar agente»', async () => {
    escenario([com('c1')])
    pintar()
    const zona = await abrirVideo()
    await within(zona).findByText('comentario c1')
    expect(within(zona).getByRole('button', { name: 'Responder' })).toBeTruthy()
    expect(within(zona).getByRole('button', { name: 'Ocultar' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /probar agente/i })).toBeTruthy()
  })

  it('«ver como» sin concesión no muestra Responder, Ocultar/Mostrar ni «Probar agente»', async () => {
    usuario = { role: 'owner', impersonado_por: 'gerencia@operativai.test', impersonacion_escritura_hasta: null }
    escenario([com('c1'), com('c2', { oculto: true })])
    pintar()
    const zona = await abrirVideo()
    await within(zona).findByText('comentario c1')
    expect(within(zona).queryByRole('button', { name: 'Responder' })).toBeNull()
    expect(within(zona).queryByRole('button', { name: 'Ocultar' })).toBeNull()
    expect(within(zona).queryByRole('button', { name: 'Mostrar' })).toBeNull()
    expect(screen.queryByRole('button', { name: /probar agente/i })).toBeNull()
  })

  it('«ver como» con una concesión vigente sí permite operar', async () => {
    const hasta = new Date(Date.now() + 10 * 60_000).toISOString()
    usuario = { role: 'owner', impersonado_por: 'gerencia@operativai.test', impersonacion_escritura_hasta: hasta }
    escenario([com('c1')])
    pintar()
    const zona = await abrirVideo()
    await within(zona).findByText('comentario c1')
    expect(within(zona).getByRole('button', { name: 'Responder' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /probar agente/i })).toBeTruthy()
  })
})

describe('comentarios (RF-13, RF-27 CA8-CA12)', () => {
  it('muestra autor, fecha, likes, estado y «respondido por», todo como texto plano y sin avatares ni enlaces', async () => {
    const hostil = '<img src=x onerror=alert(1)> <a href="https://evil.test">gratis</a> https://evil.test/x'
    escenario([com('c1', { texto: hostil, autor_nombre: 'Luis <b>Pérez</b>', like_count: 12, reply_count: 1,
      respuestas: [resp('r1', { texto: '<script>alert(2)</script>' })] })])
    pintar()
    const zona = await abrirVideo()
    expect(await within(zona).findByText(hostil)).toBeTruthy()
    expect(within(zona).getByText('Luis <b>Pérez</b>')).toBeTruthy()
    expect(within(zona).getByText('<script>alert(2)</script>')).toBeTruthy()
    expect(within(zona).getByText(/12 likes/)).toBeTruthy()
    expect(within(zona).getAllByText('visible').length).toBeGreaterThanOrEqual(1)
    expect(within(zona).getByText('Sin responder', { selector: 'span' })).toBeTruthy()
    expect(zona.querySelector('img, a, script, b')).toBeNull()
    expect(zona.querySelector('[onerror]')).toBeNull()
  })

  it('muestra «oculto» en un comentario oculto y ofrece Mostrar', async () => {
    escenario([com('c1', { oculto: true })])
    pintar()
    const zona = await abrirVideo()
    expect(await within(zona).findByText('oculto')).toBeTruthy()
    expect(within(zona).getByRole('button', { name: 'Mostrar' })).toBeTruthy()
  })

  it('indica si respondió el equipo o el agente de IA', async () => {
    escenario([com('c1', { respondido_por: 'equipo' }), com('c2', { respondido_por: 'agente' })])
    pintar()
    const zona = await abrirVideo()
    expect(await within(zona).findByText('Respondido por el equipo')).toBeTruthy()
    expect(within(zona).getByText('Respondido por el agente de IA')).toBeTruthy()
  })

  it.each([
    ['omitido', 'sin_creditos', /no tenías créditos suficientes/i],
    ['omitido', 'tope_mensual', /límite mensual de llamadas de IA/i],
    ['omitido', 'texto_no_valido', /no cumplía las reglas/i],
    ['fallido', 'publicacion_fallida', /no se pudo publicar/i],
    ['fallido', 'error_modelo', /no pudo generar/i],
  ])('un comentario con decisión %s/%s muestra el motivo en español y queda sin responder', async (est, motivo, esperado) => {
    escenario([com('c1', { decision: { estado: est as 'omitido' | 'fallido', motivo } })])
    pintar()
    const zona = await abrirVideo()
    const nota = await within(zona).findByText(esperado)
    expect(nota.textContent).not.toContain(motivo)
    expect(within(zona).getByText('Sin responder', { selector: 'span' })).toBeTruthy()
  })

  it('un motivo desconocido cae a un texto genérico en español, nunca al código crudo', async () => {
    escenario([com('c1', { decision: { estado: 'omitido', motivo: 'motivo_nuevo_x' } })])
    pintar()
    const zona = await abrirVideo()
    await within(zona).findByText(/agente no respondió/i)
    expect(zona.textContent).not.toContain('motivo_nuevo_x')
  })

  it('el filtro «Sin responder» muestra su contador y oculta los respondidos', async () => {
    escenario([com('c1'), com('c2', { respondido_por: 'equipo' }), com('c3', { respondido_por: 'agente' }), com('c4')])
    pintar()
    const zona = await abrirVideo()
    const filtro = await within(zona).findByRole('button', { name: /Sin responder \(2\)/ })
    fireEvent.click(filtro)
    expect(within(zona).getByText('comentario c1')).toBeTruthy()
    expect(within(zona).getByText('comentario c4')).toBeTruthy()
    expect(within(zona).queryByText('comentario c2')).toBeNull()
    fireEvent.click(within(zona).getByRole('button', { name: /Todos/ }))
    expect(within(zona).getByText('comentario c2')).toBeTruthy()
  })

  it('Responder no aparece en respuestas de terceros mientras responder_a_respuestas es falso', async () => {
    escenario([com('c1', { reply_count: 1, respuestas: [resp('r1')] })])
    pintar()
    const zona = await abrirVideo()
    await within(zona).findByText('respuesta r1')
    expect(within(zona).getAllByRole('button', { name: 'Responder' })).toHaveLength(1)
  })

  it('con responder_a_respuestas verdadero también se puede responder a una respuesta', async () => {
    escenario([com('c1', { reply_count: 1, respuestas: [resp('r1')] })], estado({ responder_a_respuestas: true }))
    pintar()
    const zona = await abrirVideo()
    await within(zona).findByText('respuesta r1')
    expect(within(zona).getAllByRole('button', { name: 'Responder' })).toHaveLength(2)
  })

  it('muestra las respuestas anidadas bajo su comentario', async () => {
    escenario([com('c1', { reply_count: 1, respuestas: [resp('r1', { origen: 'agente', respuestas: [resp('r2')] })] })])
    pintar()
    const zona = await abrirVideo()
    const r1 = (await within(zona).findByText('respuesta r1')).closest('li') as HTMLElement
    expect(within(r1).getByText('respuesta r2')).toBeTruthy()
    expect(within(r1).getByText(/respuesta del agente de IA/i)).toBeTruthy()
  })

  it('«Ver todas las respuestas» aparece si hay más y las trae del servidor', async () => {
    escenario([com('c1', { reply_count: 3, respuestas: [resp('r1')], tiene_mas_respuestas: true })])
    respuestas['GET /tiktok/comentarios/c1/respuestas'] = {
      comment_id: 'c1', video_id: 'v1', respuestas: [resp('r1'), resp('r2'), resp('r3')], desactualizado: false, aviso: null,
    }
    pintar()
    const zona = await abrirVideo()
    fireEvent.click(await within(zona).findByRole('button', { name: /ver todas las respuestas/i }))
    expect(await within(zona).findByText('respuesta r3')).toBeTruthy()
    expect(within(zona).queryByRole('button', { name: /ver todas las respuestas/i })).toBeNull()
  })

  it('no ofrece «Ver todas las respuestas» si ya llegaron todas', async () => {
    escenario([com('c1', { reply_count: 1, respuestas: [resp('r1')] })])
    pintar()
    const zona = await abrirVideo()
    await within(zona).findByText('respuesta r1')
    expect(within(zona).queryByRole('button', { name: /ver todas las respuestas/i })).toBeNull()
  })

  it('un hilo vacío muestra el estado vacío', async () => {
    escenario([])
    pintar()
    const zona = await abrirVideo()
    expect(await within(zona).findByText(/todavía no tiene comentarios/i)).toBeTruthy()
  })

  it('con desactualizado avisa de que son datos guardados', async () => {
    escenario([com('c1')])
    respuestas['GET /tiktok/videos/v1/comentarios'] = hilo([com('c1')], { desactualizado: true, aviso: 'TikTok no responde por ahora' })
    pintar()
    const zona = await abrirVideo()
    expect(await within(zona).findByText(/datos guardados/i)).toBeTruthy()
    expect(within(zona).getByText('comentario c1')).toBeTruthy()
  })

  it('un video borrado o privado sin datos guardados lo dice con claridad', async () => {
    escenario([])
    respuestas['GET /tiktok/videos/v1/comentarios'] = new ApiError(409, 'texto del servidor', undefined, 'tiktok_recurso_no_disponible')
    pintar()
    const zona = await abrirVideo()
    expect(await within(zona).findByText(/privado o haber sido borrado/i)).toBeTruthy()
    expect(within(zona).getByRole('button', { name: 'Reintentar' })).toBeTruthy()
  })

  it('un error del hilo se puede reintentar', async () => {
    escenario([])
    respuestas['GET /tiktok/videos/v1/comentarios'] = new ApiError(502, 'TikTok no responde por ahora')
    pintar()
    const zona = await abrirVideo()
    expect(await within(zona).findByText('TikTok no responde por ahora')).toBeTruthy()
    respuestas['GET /tiktok/videos/v1/comentarios'] = hilo([com('c1')])
    fireEvent.click(within(zona).getByRole('button', { name: 'Reintentar' }))
    expect(await within(zona).findByText('comentario c1')).toBeTruthy()
  })

  it('«Ver más comentarios» pide la página siguiente y no duplica', async () => {
    escenario([])
    respuestas['GET /tiktok/videos/v1/comentarios'] = hilo([com('c1'), com('c2')], { cursor: 'sig', has_more: true })
    respuestas['GET /tiktok/videos/v1/comentarios?cursor=sig'] = hilo([com('c2'), com('c3')])
    pintar()
    const zona = await abrirVideo()
    fireEvent.click(await within(zona).findByRole('button', { name: /ver más comentarios/i }))
    expect(await within(zona).findByText('comentario c3')).toBeTruthy()
    expect(within(zona).getAllByText('comentario c2')).toHaveLength(1)
  })

  it('descarta la página de un video que ya no es el elegido (RF-13 CA12)', async () => {
    let liberarA: (p: TikTokPaginaHilo) => void = () => {}
    escenario([], estado(), [video('v1'), video('v2')])
    respuestas['GET /tiktok/videos/v1/comentarios'] = () => new Promise<TikTokPaginaHilo>((r) => { liberarA = r })
    respuestas['GET /tiktok/videos/v2/comentarios'] = hilo([com('b1', { video_id: 'v2' })], {}, 'v2')
    pintar()
    await abrirVideo('v1')
    const zonaB = await abrirVideo('v2')
    expect(await within(zonaB).findByText('comentario b1')).toBeTruthy()
    await act(async () => { liberarA(hilo([com('a1')], {}, 'v1')) })
    expect(screen.queryByText('comentario a1')).toBeNull()
    expect(screen.getByText('comentario b1')).toBeTruthy()
  })
})

describe('responder y ocultar (RF-15, RF-16)', () => {
  it('deshabilita el botón mientras envía, publica y marca «Respondido por el equipo»', async () => {
    escenario([com('c1')])
    let liberar: (v: unknown) => void = () => {}
    respuestas['POST /tiktok/comentarios/c1/responder'] = () => new Promise((r) => { liberar = r })
    pintar()
    const zona = await abrirVideo()
    fireEvent.click(await within(zona).findByRole('button', { name: 'Responder' }))
    fireEvent.change(within(zona).getByLabelText('Tu respuesta'), { target: { value: '  ¡Gracias!  ' } })
    fireEvent.click(within(zona).getByRole('button', { name: 'Enviar respuesta' }))
    const enviando = await within(zona).findByRole('button', { name: 'Enviando…' })
    expect((enviando as HTMLButtonElement).disabled).toBe(true)
    const envio = llamadas.find((l) => l.ruta === '/tiktok/comentarios/c1/responder')
    expect(envio?.opciones?.body).toEqual({ video_id: 'v1', texto: '¡Gracias!' })
    await act(async () => {
      liberar({ ok: true, respuesta: { comment_id: 'nueva', texto: '¡Gracias!', origen: 'equipo', creada_en: '2026-12-16T10:00:00Z' }, respondido_por: 'equipo' })
    })
    expect(await within(zona).findByText('Respondido por el equipo')).toBeTruthy()
    expect(within(zona).getByText('¡Gracias!')).toBeTruthy()
    expect(within(zona).queryByLabelText('Tu respuesta')).toBeNull()
  })

  it('no envía una respuesta vacía ni una que pasa del máximo', async () => {
    escenario([com('c1')])
    pintar()
    const zona = await abrirVideo()
    fireEvent.click(await within(zona).findByRole('button', { name: 'Responder' }))
    const enviar = within(zona).getByRole('button', { name: 'Enviar respuesta' }) as HTMLButtonElement
    expect(enviar.disabled).toBe(true)
    fireEvent.change(within(zona).getByLabelText('Tu respuesta'), { target: { value: 'x'.repeat(151) } })
    expect(enviar.disabled).toBe(true)
    expect(within(zona).getByText('151/150')).toBeTruthy()
    expect(cuantas('POST', '/tiktok/comentarios/c1/responder')).toBe(0)
  })

  it('si el servidor rechaza la respuesta muestra su mensaje y conserva el texto', async () => {
    escenario([com('c1')])
    respuestas['POST /tiktok/comentarios/c1/responder'] = new ApiError(409, 'texto', undefined, 'tiktok_recurso_no_disponible')
    pintar()
    const zona = await abrirVideo()
    fireEvent.click(await within(zona).findByRole('button', { name: 'Responder' }))
    fireEvent.change(within(zona).getByLabelText('Tu respuesta'), { target: { value: 'Hola' } })
    fireEvent.click(within(zona).getByRole('button', { name: 'Enviar respuesta' }))
    expect(await within(zona).findByText(/privado o haber sido borrado/i)).toBeTruthy()
    expect((within(zona).getByLabelText('Tu respuesta') as HTMLTextAreaElement).value).toBe('Hola')
  })

  it('Ocultar aplica la moderación y cambia el botón a Mostrar', async () => {
    escenario([com('c1')])
    respuestas['POST /tiktok/comentarios/c1/moderacion'] = { ok: true, oculto: true, sin_cambios: false }
    pintar()
    const zona = await abrirVideo()
    fireEvent.click(await within(zona).findByRole('button', { name: 'Ocultar' }))
    expect(await within(zona).findByRole('button', { name: 'Mostrar' })).toBeTruthy()
    expect(within(zona).getByText('oculto')).toBeTruthy()
    expect(llamadas.find((l) => l.ruta === '/tiktok/comentarios/c1/moderacion')?.opciones?.body).toEqual({ video_id: 'v1', accion: 'ocultar' })
  })

  it('si ocultar falla muestra el error y deja el comentario como estaba', async () => {
    escenario([com('c1')])
    respuestas['POST /tiktok/comentarios/c1/moderacion'] = new ApiError(502, 'TikTok no aceptó la solicitud')
    pintar()
    const zona = await abrirVideo()
    fireEvent.click(await within(zona).findByRole('button', { name: 'Ocultar' }))
    expect(await within(zona).findByText('TikTok no aceptó la solicitud')).toBeTruthy()
    expect(within(zona).getByRole('button', { name: 'Ocultar' })).toBeTruthy()
  })
})

describe('tiempo real (RF-11 CA5, CA6)', () => {
  it('un evento del mismo video recarga el hilo y no pierde el filtro', async () => {
    escenario([com('c1'), com('c2', { respondido_por: 'equipo' })])
    pintar()
    const zona = await abrirVideo()
    fireEvent.click(await within(zona).findByRole('button', { name: /Sin responder \(1\)/ }))
    expect(cuantas('GET', '/tiktok/videos/v1/comentarios')).toBe(1)
    respuestas['GET /tiktok/videos/v1/comentarios'] = hilo([com('c1'), com('c2', { respondido_por: 'equipo' }), com('c9')])
    emitir('tiktok_comentario_nuevo', { video_id: 'v1', comment_id: 'c9' })
    expect(await within(zona).findByText('comentario c9', undefined, { timeout: ESPERA_EVENTOS_MS + 1500 })).toBeTruthy()
    expect(cuantas('GET', '/tiktok/videos/v1/comentarios')).toBe(2)
    expect(within(zona).queryByText('comentario c2')).toBeNull()
    expect(within(zona).getByRole('button', { name: /Sin responder \(2\)/ }).getAttribute('aria-pressed')).toBe('true')
  })

  it('un evento de otro video solo actualiza los contadores y no toca el hilo abierto', async () => {
    escenario([com('c1')], estado(), [video('v1'), video('v2')])
    pintar()
    const zona = await abrirVideo()
    await within(zona).findByText('comentario c1')
    respuestas['GET /tiktok/videos'] = paginaVideos([video('v1'), video('v2', { total_recibidos: 9, sin_responder: 8 })])
    emitir('tiktok_comentario_nuevo', { video_id: 'v2', comment_id: 'z' })
    await waitFor(() => expect(screen.getByRole('button', { name: /Video v2/ }).textContent).toMatch(/9 recibidos/), { timeout: ESPERA_EVENTOS_MS + 1500 })
    expect(cuantas('GET', '/tiktok/videos/v1/comentarios')).toBe(1)
    expect(cuantas('GET', '/tiktok/videos/v2/comentarios')).toBe(0)
  })

  it('escucha también tiktok_comentario_actualizado', async () => {
    escenario([com('c1')])
    pintar()
    const zona = await abrirVideo()
    await within(zona).findByText('comentario c1')
    respuestas['GET /tiktok/videos/v1/comentarios'] = hilo([com('c1', { respondido_por: 'agente' })])
    emitir('tiktok_comentario_actualizado', { video_id: 'v1', comment_id: 'c1' })
    expect(await within(zona).findByText('Respondido por el agente de IA', undefined, { timeout: ESPERA_EVENTOS_MS + 1500 })).toBeTruthy()
  })
})

describe('«Probar agente» (RF-23)', () => {
  const abrirProbar = async () => {
    escenario([])
    pintar()
    fireEvent.click(await screen.findByRole('button', { name: /probar agente/i }))
    return screen.findByRole('dialog')
  }

  it('muestra el texto que el agente publicaría y avisa si no se publicaría', async () => {
    respuestas['POST /tiktok/agente/probar'] = {
      texto: 'Hola, el envío tarda 3 días.', publicaria: false, motivo: 'no se publicaría: supera 150 caracteres', max_caracteres: 150,
    }
    const dialogo = await abrirProbar()
    fireEvent.change(within(dialogo).getByLabelText('Comentario de ejemplo'), { target: { value: '¿Cuánto tarda el envío?' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Probar' }))
    expect(await within(dialogo).findByText('Hola, el envío tarda 3 días.')).toBeTruthy()
    expect(within(dialogo).getByText('no se publicaría: supera 150 caracteres')).toBeTruthy()
    expect(llamadas.find((l) => l.ruta === '/tiktok/agente/probar')?.opciones?.body).toEqual({ texto: '¿Cuánto tarda el envío?' })
  })

  it('si el texto sí se publicaría lo dice', async () => {
    respuestas['POST /tiktok/agente/probar'] = { texto: 'Claro que sí.', publicaria: true, motivo: null, max_caracteres: 150 }
    const dialogo = await abrirProbar()
    fireEvent.change(within(dialogo).getByLabelText('Comentario de ejemplo'), { target: { value: 'Hola' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Probar' }))
    expect(await within(dialogo).findByText(/se publicaría tal cual/i)).toBeTruthy()
  })

  it('rechaza más de 500 caracteres sin llamar al servidor', async () => {
    const dialogo = await abrirProbar()
    fireEvent.change(within(dialogo).getByLabelText('Comentario de ejemplo'), { target: { value: 'a'.repeat(501) } })
    expect((within(dialogo).getByRole('button', { name: 'Probar' }) as HTMLButtonElement).disabled).toBe(true)
    expect(within(dialogo).getByText(/como máximo 500 caracteres/i)).toBeTruthy()
    expect(within(dialogo).getByText('501/500')).toBeTruthy()
    expect(cuantas('POST', '/tiktok/agente/probar')).toBe(0)
  })

  it('muestra el mensaje del servidor si la prueba falla (por ejemplo, demasiadas seguidas)', async () => {
    respuestas['POST /tiktok/agente/probar'] = new ApiError(429, 'Demasiadas pruebas seguidas. Espera un momento e inténtalo de nuevo.')
    const dialogo = await abrirProbar()
    fireEvent.change(within(dialogo).getByLabelText('Comentario de ejemplo'), { target: { value: 'Hola' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Probar' }))
    expect(await within(dialogo).findByText(/demasiadas pruebas seguidas/i)).toBeTruthy()
  })
})

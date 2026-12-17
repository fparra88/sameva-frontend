import { describe, expect, it } from 'vitest'
import {
  agregarRespuesta, contarSinResponder, descartarPaginaAjena, fusionarPaginas, marcarOculto, ordenarHilo, textoAviso, urlHttps,
  type TikTokComentario, type TikTokPaginaHilo, type TikTokRespuesta,
} from './hilo'

function comentario(id: string, extra: Partial<TikTokComentario> = {}): TikTokComentario {
  return {
    comment_id: id, video_id: 'v1', texto: `texto ${id}`, autor_nombre: 'Ana', creado_tiktok: '2026-12-01T10:00:00Z',
    like_count: 0, reply_count: 0, oculto: false, respondido_por: 'ninguno', respuestas: [], tiene_mas_respuestas: false,
    decision: null, ...extra,
  }
}
const pagina = (video_id: string, comentarios: TikTokComentario[] = []): TikTokPaginaHilo => ({
  video_id, comentarios, cursor: null, has_more: false, desactualizado: false, aviso: null,
})
const resp = (id: string, extra: Partial<TikTokRespuesta> = {}): TikTokRespuesta => ({
  comment_id: id, texto: 'r', autor_nombre: null, creado_tiktok: null, like_count: null, reply_count: null,
  oculto: false, origen: 'tiktok', respuestas: [], ...extra,
})

describe('descartarPaginaAjena (RF-13 CA12)', () => {
  it('conserva la página del video elegido', () => {
    const p = pagina('v1', [comentario('a')])
    expect(descartarPaginaAjena('v1', p)).toBe(p)
  })
  it('descarta la página de otro video aunque llegue tarde', () => {
    expect(descartarPaginaAjena('v2', pagina('v1', [comentario('a')]))).toBeNull()
  })
  it('descarta todo si ya no hay video elegido', () => {
    expect(descartarPaginaAjena(null, pagina('v1'))).toBeNull()
  })
})

describe('fusionarPaginas', () => {
  it('no duplica por comment_id y la versión nueva reemplaza a la vieja', () => {
    const actual = [comentario('a', { texto: 'viejo' }), comentario('b')]
    const nueva = [comentario('a', { texto: 'nuevo' }), comentario('c')]
    const r = fusionarPaginas(actual, nueva)
    expect(r.map((c) => c.comment_id).sort()).toEqual(['a', 'b', 'c'])
    expect(r.find((c) => c.comment_id === 'a')?.texto).toBe('nuevo')
  })
  it('no modifica las listas de entrada', () => {
    const actual = [comentario('a')]
    fusionarPaginas(actual, [comentario('b')])
    expect(actual).toHaveLength(1)
  })
  it('una página vacía deja el hilo igual', () => {
    expect(fusionarPaginas([comentario('a')], [])).toHaveLength(1)
  })
})

describe('ordenarHilo', () => {
  it('fecha descendente', () => {
    const r = ordenarHilo([
      comentario('a', { creado_tiktok: '2026-12-01T10:00:00Z' }),
      comentario('b', { creado_tiktok: '2026-12-03T10:00:00Z' }),
      comentario('c', { creado_tiktok: '2026-12-02T10:00:00Z' }),
    ])
    expect(r.map((c) => c.comment_id)).toEqual(['b', 'c', 'a'])
  })
  it('en empate de fecha, por id (descendente, igual que el servidor)', () => {
    const f = '2026-12-01T10:00:00Z'
    const r = ordenarHilo([comentario('a', { creado_tiktok: f }), comentario('c', { creado_tiktok: f }), comentario('b', { creado_tiktok: f })])
    expect(r.map((c) => c.comment_id)).toEqual(['c', 'b', 'a'])
  })
  it('sin fecha va al final y no rompe', () => {
    const r = ordenarHilo([comentario('a', { creado_tiktok: null }), comentario('b')])
    expect(r.map((c) => c.comment_id)).toEqual(['b', 'a'])
  })
  it('no muta la entrada', () => {
    const e = [comentario('a', { creado_tiktok: '2026-12-01T10:00:00Z' }), comentario('b', { creado_tiktok: '2026-12-02T10:00:00Z' })]
    ordenarHilo(e)
    expect(e[0].comment_id).toBe('a')
  })
})

describe('contarSinResponder', () => {
  it('cuenta solo los de nivel superior sin respuesta de la plataforma', () => {
    expect(contarSinResponder([
      comentario('a'), comentario('b', { respondido_por: 'equipo' }), comentario('c', { respondido_por: 'agente' }),
      comentario('d', { decision: { estado: 'omitido', motivo: 'sin_creditos' } }),
    ])).toBe(2)
  })
  it('lista vacía = 0', () => { expect(contarSinResponder([])).toBe(0) })
})

describe('agregarRespuesta y marcarOculto', () => {
  it('agrega la respuesta bajo el comentario y marca quién respondió', () => {
    const r = agregarRespuesta([comentario('a'), comentario('b')], 'a', resp('x', { origen: 'equipo' }), 'equipo')
    expect(r[0].respuestas.map((x) => x.comment_id)).toEqual(['x'])
    expect(r[0].respondido_por).toBe('equipo')
    expect(r[1].respuestas).toHaveLength(0)
  })
  it('agrega bajo una respuesta anidada sin tocar el resto', () => {
    const base = comentario('a', { respuestas: [resp('r1')] })
    const r = agregarRespuesta([base], 'r1', resp('x'), 'equipo')
    expect(r[0].respuestas[0].respuestas.map((x) => x.comment_id)).toEqual(['x'])
    expect(r[0].respondido_por).toBe('ninguno')
  })
  it('marca oculto un comentario o una respuesta anidada', () => {
    const base = [comentario('a', { respuestas: [resp('r1')] })]
    expect(marcarOculto(base, 'a', true)[0].oculto).toBe(true)
    expect(marcarOculto(base, 'r1', true)[0].respuestas[0].oculto).toBe(true)
    expect(base[0].oculto).toBe(false)
  })
})

describe('urlHttps (RF-12 CA4)', () => {
  it('solo acepta https', () => {
    expect(urlHttps('https://www.tiktok.com/@a/video/1')).toBe('https://www.tiktok.com/@a/video/1')
    expect(urlHttps('http://www.tiktok.com/x')).toBeNull()
    expect(urlHttps('javascript:alert(1)')).toBeNull()
    expect(urlHttps('//evil.com')).toBeNull()
    expect(urlHttps(null)).toBeNull()
    expect(urlHttps('')).toBeNull()
  })
})

describe('textoAviso (aviso del servidor)', () => {
  it('lee el mensaje venga como texto o como {codigo, mensaje}', () => {
    expect(textoAviso('TikTok no responde por ahora')).toBe('TikTok no responde por ahora')
    expect(textoAviso({ codigo: 'tiktok_no_responde', mensaje: 'TikTok no responde por ahora' })).toBe('TikTok no responde por ahora')
    expect(textoAviso(null)).toBeNull()
    expect(textoAviso({ codigo: 'x' })).toBeNull()
    expect(textoAviso('  ')).toBeNull()
  })
})

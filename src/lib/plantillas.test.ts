import { describe, expect, it } from 'vitest'
import { conCuenta, errorBorrador, etiquetaCuenta, faltanValores, normalizarNombre, partesDe, sustituir, variablesDe } from './plantillas'
import type { PlantillaCrearIn } from './tipos'

// Mismos casos que backend/tests/test_plantillas_tenant.py: si cambia una regla, cambian los dos.
const base: PlantillaCrearIn = { nombre: 'promo', idioma: 'es_MX', categoria: 'UTILITY', cuerpo: 'Hola', ejemplos_cuerpo: [], botones: [] }

describe('nombre (espejo de validar_nombre)', () => {
  it.each(['promo_verano', 'a1', 'x'.repeat(512)])('%s es válido', (nombre) => {
    expect(errorBorrador({ ...base, nombre })).toBeNull()
  })
  it.each(['', 'Promo', 'con espacio', 'tilde_á', 'x'.repeat(513), 'a-b'])('%s no', (nombre) => {
    expect(errorBorrador({ ...base, nombre })).toMatch(/minúsculas/)
  })
  it('normaliza lo que se escribe', () => {
    expect(normalizarNombre('Promo Verano-Ñandú!')).toBe('promo_verano_nandu')
  })
})

describe('variables', () => {
  it('en orden y sin repetidos', () => {
    expect(variablesDe('{{2}} y {{1}} y {{2}}')).toEqual([2, 1])
    expect(variablesDe('sin variables')).toEqual([])
  })

  it('cuerpo con variables y ejemplos pasa', () => {
    expect(errorBorrador({ ...base, cuerpo: 'Hola {{1}}, tu cita es el {{2}}.', ejemplos_cuerpo: ['Ana', 'lunes'], pie: 'Gracias' })).toBeNull()
  })

  it.each([
    ['Hola {{1}} y {{3}}.', ['a', 'b'], /consecutivas/],
    ['{{1}} te saluda', ['a'], /empezar ni terminar/],
    ['Te saluda {{1}}', ['a'], /empezar ni terminar/],
    ['Hola {{1}}, ok', [], /ejemplo/],
    ['Hola {{1}}, ok', ['  '], /ejemplo/],
    ['', [], /obligatorio/],
    ['x'.repeat(1025), [], /1024/],
  ])('cuerpo %s es inválido', (cuerpo, ejemplos, error) => {
    expect(errorBorrador({ ...base, cuerpo: cuerpo as string, ejemplos_cuerpo: ejemplos as string[] })).toMatch(error as RegExp)
  })

  it('el encabezado admite una sola variable y pide su ejemplo', () => {
    expect(errorBorrador({ ...base, encabezado: 'Hola {{1}} {{2}}' })).toMatch(/como máximo 1/)
    expect(errorBorrador({ ...base, encabezado: 'Hola {{1}}' })).toMatch(/encabezado \(1\)/)
    expect(errorBorrador({ ...base, encabezado: 'Hola {{1}}', ejemplo_encabezado: 'Ana' })).toBeNull()
  })
})

describe('pie y botones', () => {
  it('el pie no admite variables y el botón URL pide https', () => {
    expect(errorBorrador({ ...base, pie: 'Pie {{1}}' })).toMatch(/pie no admite/)
    expect(errorBorrador({ ...base, botones: [{ tipo: 'URL', texto: 'Ver', url: 'http://x.com' }] })).toMatch(/https/)
    expect(errorBorrador({ ...base, botones: [{ tipo: 'URL', texto: 'Ver', url: 'https://x.com' }] })).toBeNull()
  })
  it('teléfono con + y texto de hasta 25', () => {
    expect(errorBorrador({ ...base, botones: [{ tipo: 'PHONE_NUMBER', texto: 'Llamar', telefono: '593999999999' }] })).toMatch(/teléfono/)
    expect(errorBorrador({ ...base, botones: [{ tipo: 'QUICK_REPLY', texto: 'x'.repeat(26) }] })).toMatch(/25/)
  })
})

describe('envío', () => {
  it('pone los valores y deja visible lo que falta', () => {
    expect(sustituir('Hola {{1}}, pedido {{2}}', ['Luis'])).toBe('Hola Luis, pedido {{2}}')
    const comps = [{ type: 'HEADER', format: 'TEXT', text: 'Para {{1}}' }, { type: 'BODY', text: 'Hola {{1}}' }, { type: 'FOOTER', text: 'Gracias' }]
    expect(partesDe(comps, ['Ana'], 'Ana')).toMatchObject({ encabezado: 'Para Ana', cuerpo: 'Hola Ana', pie: 'Gracias' })
  })
  it('exige todos los valores (espejo de parametros_de_envio)', () => {
    expect(faltanValores(1, ['Luis'], false, '')).toBe(false)
    expect(faltanValores(1, [], false, '')).toBe(true)
    expect(faltanValores(1, [' '], false, '')).toBe(true)
    expect(faltanValores(0, [], true, '')).toBe(true)
  })
})

describe('cuentas (varias WABAs)', () => {
  it('agrega la cuenta a la ruta', () => {
    expect(conCuenta('/plantillas-whatsapp', 'W1')).toBe('/plantillas-whatsapp?cuenta=W1')
    expect(conCuenta('/plantillas-whatsapp?estado=APPROVED', 'W1')).toBe('/plantillas-whatsapp?estado=APPROVED&cuenta=W1')
    expect(conCuenta('/plantillas-whatsapp', null)).toBe('/plantillas-whatsapp')
  })
  it('nombra la cuenta por sus números, el principal primero', () => {
    const numeros = [
      { id: '1', telefono_visible: '+52 81 1111', es_principal: false },
      { id: '2', telefono_visible: '+52 55 2222', es_principal: true },
      { id: '3', telefono_visible: null, es_principal: false },
    ]
    expect(etiquetaCuenta({ clave: 'W', de_avisos: true, numeros })).toBe('+52 55 2222 · +52 81 1111 y 1 más')
    expect(etiquetaCuenta({ clave: 'W', de_avisos: false, numeros: [numeros[2]] })).toBe('Número sin teléfono visible')
  })
})

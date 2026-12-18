import { describe, expect, it } from 'vitest'
import { erroresRespuesta, errorDefinicion, idDeCampo, separarTelefonos } from './formularios'
import type { CampoFormulario } from './tipos'

// Mismos casos que backend/tests/test_formularios_reglas.py: si cambia una regla, cambian los dos.
const campo = (p: Partial<CampoFormulario> = {}): CampoFormulario => ({ id: 'nombre', tipo: 'texto', etiqueta: 'Nombre', obligatorio: true, ...p })

describe('definición', () => {
  it('válida', () => expect(errorDefinicion([campo(), campo({ id: 'c', tipo: 'opcion', opciones: ['a', 'b'] })])).toBeNull())
  it('etiqueta vacía', () => expect(errorDefinicion([campo({ etiqueta: ' ' })])).toMatch(/etiqueta/))
  it('opción sin opciones', () => expect(errorDefinicion([campo({ tipo: 'opcion', opciones: [] })])).toMatch(/opción/))
  it('opciones repetidas', () => expect(errorDefinicion([campo({ tipo: 'multiple', opciones: ['a', 'a'] })])).toMatch(/repetidas/))
  it('más de 30 campos', () => expect(errorDefinicion(Array.from({ length: 31 }, (_, i) => campo({ id: `c${i}` })))).toMatch(/30/))
})

describe('idDeCampo', () => {
  it('normaliza y evita repetidos', () => {
    expect(idDeCampo('Teléfono de contacto', [])).toBe('telefono_de_contacto')
    expect(idDeCampo('Nombre', ['nombre'])).toBe('nombre_2')
    expect(idDeCampo('123', [])).toMatch(/^[a-z][a-z0-9_]{0,31}$/)
    expect(idDeCampo('¿¿??', [])).toBe('campo')
  })
})

describe('respuesta', () => {
  const campos = [
    campo(), campo({ id: 'mail', tipo: 'email', obligatorio: false }), campo({ id: 'edad', tipo: 'numero', obligatorio: false }),
    campo({ id: 'color', tipo: 'opcion', obligatorio: false, opciones: ['Rojo', 'Azul'] }),
    campo({ id: 'dia', tipo: 'fecha', obligatorio: false }),
  ]
  it('válida', () => expect(erroresRespuesta(campos, { nombre: 'Ana', edad: '30', color: 'Rojo', dia: '2026-12-01' })).toEqual({}))
  it.each([
    [{}, 'nombre'], [{ nombre: 'x', mail: 'no' }, 'mail'], [{ nombre: 'x', edad: 'abc' }, 'edad'],
    [{ nombre: 'x', color: 'Verde' }, 'color'], [{ nombre: 'x', dia: '31/12/2026' }, 'dia'], [{ nombre: 'x'.repeat(501) }, 'nombre'],
  ])('señala el campo %#', (datos, id) => expect(erroresRespuesta(campos, datos)).toHaveProperty(id))
})

describe('teléfonos pegados', () => {
  it('separa por coma, línea y punto y coma', () => expect(separarTelefonos('55 1\n55 2, 55 3;;\r\n')).toEqual(['55 1', '55 2', '55 3']))
})

import { describe, expect, it } from 'vitest'
import { puedeConfigurar, puedeEscribir, puedeOperar } from './permisos'

const AHORA = new Date('2026-12-16T12:00:00Z')
const usuario = (extra: Record<string, unknown> = {}) => ({ role: 'owner', ...extra }) as never

describe('puedeEscribir()', () => {
  it('sin «ver como» es verdadero', () => {
    expect(puedeEscribir(usuario(), AHORA)).toBe(true)
  })
  it('en «ver como» sin concesión es falso', () => {
    expect(puedeEscribir(usuario({ impersonado_por: 'g@x.com' }), AHORA)).toBe(false)
    expect(puedeEscribir(usuario({ impersonado_por: 'g@x.com', impersonacion_escritura_hasta: null }), AHORA)).toBe(false)
  })
  it('con la concesión vencida es falso', () => {
    expect(puedeEscribir(usuario({ impersonado_por: 'g@x.com', impersonacion_escritura_hasta: '2026-12-16T11:59:59Z' }), AHORA)).toBe(false)
    expect(puedeEscribir(usuario({ impersonado_por: 'g@x.com', impersonacion_escritura_hasta: '2026-12-16T12:00:00Z' }), AHORA)).toBe(false)
  })
  it('con la concesión vigente es verdadero', () => {
    expect(puedeEscribir(usuario({ impersonado_por: 'g@x.com', impersonacion_escritura_hasta: '2026-12-16T12:30:00Z' }), AHORA)).toBe(true)
  })
  it('una fecha ilegible no concede nada', () => {
    expect(puedeEscribir(usuario({ impersonado_por: 'g@x.com', impersonacion_escritura_hasta: 'basura' }), AHORA)).toBe(false)
  })
  it('sin usuario es falso', () => {
    expect(puedeEscribir(null, AHORA)).toBe(false)
  })
})

describe('puedeConfigurar() y puedeOperar()', () => {
  it('owner y superadmin configuran; member opera pero no configura', () => {
    expect(puedeConfigurar(usuario({ role: 'owner' }), AHORA)).toBe(true)
    expect(puedeConfigurar(usuario({ role: 'superadmin' }), AHORA)).toBe(true)
    expect(puedeConfigurar(usuario({ role: 'member' }), AHORA)).toBe(false)
    expect(puedeOperar(usuario({ role: 'member' }), AHORA)).toBe(true)
  })
  it('vendedor y proveedor no operan ni configuran', () => {
    for (const role of ['vendedor', 'proveedor']) {
      expect(puedeOperar(usuario({ role }), AHORA)).toBe(false)
      expect(puedeConfigurar(usuario({ role }), AHORA)).toBe(false)
    }
  })
  it('en «ver como» sin concesión no se configura ni se opera; con concesión vigente sí', () => {
    const ver = usuario({ impersonado_por: 'g@x.com' })
    expect(puedeConfigurar(ver, AHORA)).toBe(false)
    expect(puedeOperar(ver, AHORA)).toBe(false)
    const conc = usuario({ impersonado_por: 'g@x.com', impersonacion_escritura_hasta: '2026-12-16T13:00:00Z' })
    expect(puedeConfigurar(conc, AHORA)).toBe(true)
    expect(puedeOperar(conc, AHORA)).toBe(true)
  })
})

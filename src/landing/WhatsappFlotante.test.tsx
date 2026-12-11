// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { WhatsappFlotante, enlaceWhatsappFlotante } from './WhatsappFlotante'

const montar = (ruta: string) => render(<MemoryRouter initialEntries={[ruta]}><WhatsappFlotante /></MemoryRouter>)

afterEach(cleanup)

describe('WhatsappFlotante', () => {
  it('aparece en la landing y en páginas públicas', () => {
    montar('/')
    expect(screen.getByRole('link', { name: /whatsapp/i })).toBeTruthy()
  })
  it('aparece en las páginas SEO', () => {
    montar('/casos-de-uso/inmobiliarias')
    expect(screen.getByRole('link', { name: /whatsapp/i })).toBeTruthy()
  })
  it.each(['/portal/bandeja', '/portal/entrar', '/gerencia/negocios', '/soporte/ver-como'])('no aparece en %s', (r) => {
    montar(r)
    expect(screen.queryByRole('link', { name: /whatsapp/i })).toBeNull()
  })
  it('usa el enlace del entorno si es https y cae al respaldo si no', () => {
    expect(enlaceWhatsappFlotante('https://wa.me/5215512345678?text=Hola')).toBe('https://wa.me/5215512345678?text=Hola')
    expect(enlaceWhatsappFlotante('javascript:alert(1)')).toMatch(/^https:\/\/wa\.me\//)
    expect(enlaceWhatsappFlotante('')).toMatch(/^https:\/\/wa\.me\//)
    expect(enlaceWhatsappFlotante(undefined)).toMatch(/^https:\/\/wa\.me\//)
  })
})

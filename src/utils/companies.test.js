import { describe, it, expect } from 'vitest'
import { companyForSheet, enabledCompanies } from './companies'

const hp = { id: 'a', razonSocial: 'Servicios HP SpA', alias: 'HP', rut: '77225629-9' }
const otra = { id: 'b', razonSocial: 'Agrícola Dos Ltda', alias: 'Dos', rut: '76123456-7' }
const vieja = { id: 'c', razonSocial: 'Empresa Vieja', alias: 'Vieja', enabled: false }

describe('enabledCompanies', () => {
  it('deja fuera las deshabilitadas y ordena por su nombre', () => {
    expect(enabledCompanies([hp, vieja, otra]).map((c) => c.id)).toEqual(['b', 'a'])
  })

  it('sin empresas configuradas no hay ninguna', () => {
    expect(enabledCompanies(undefined)).toEqual([])
  })
})

describe('companyForSheet', () => {
  it('es la que eligió este teléfono', () => {
    expect(companyForSheet([hp, otra], 'a')).toBe(hp)
  })

  it('sin elección es la primera', () => {
    expect(companyForSheet([hp, otra], '')).toBe(otra)
  })

  it('si la elegida ya no está, es la primera', () => {
    expect(companyForSheet([hp], 'b')).toBe(hp)
  })

  it('sin ninguna no inventa una', () => {
    expect(companyForSheet([vieja], 'c')).toBe(null)
  })
})

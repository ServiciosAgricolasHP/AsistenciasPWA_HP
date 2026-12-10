import { describe, it, expect } from 'vitest'
import { enabledLeaderNames, leaderNameOf, normalizeLeader } from './groupLeaders'

describe('leaderNameOf', () => {
  it('lee el nombre nuevo, el viejo o el id, siempre en mayúsculas', () => {
    expect(leaderNameOf({ name: ' juan ' })).toBe('JUAN')
    expect(leaderNameOf({ nombre: 'Ana' })).toBe('ANA')
    expect(leaderNameOf({ id: 'CHILENOS' })).toBe('CHILENOS')
    expect(leaderNameOf(null)).toBe('')
  })

  it('normalizeLeader no rompe con valores sin contenido', () => {
    expect(normalizeLeader(null)).toBe('')
    expect(normalizeLeader(0)).toBe('')
  })
})

describe('enabledLeaderNames', () => {
  const leaders = [
    { id: '1', name: 'zulema', habilitado: true },
    { id: '2', name: 'ana', habilitado: true },
    { id: '3', name: 'inactivo', habilitado: false },
  ]

  it('solo los habilitados, en orden alfabético', () => {
    expect(enabledLeaderNames(leaders)).toEqual(['ANA', 'ZULEMA'])
  })

  it('con dos documentos del mismo nombre, basta uno habilitado', () => {
    const repetido = [...leaders, { id: '4', name: 'INACTIVO', habilitado: true }]
    expect(enabledLeaderNames(repetido)).toContain('INACTIVO')
  })

  it('sin lista, ninguno', () => {
    expect(enabledLeaderNames(null)).toEqual([])
  })
})

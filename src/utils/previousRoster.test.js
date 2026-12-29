import { describe, it, expect } from 'vitest'
import { rosterSourceOf, suggestedWorkers } from './previousRoster'

const sheets = [
  { id: 'a', faenaId: 'f1', workerIds: ['w1', 'w2'] },
  { id: 'b', faenaId: 'f2', workerIds: ['w3', 'w4', 'w5'] },
  { id: 'c', faenaId: 'f3', workerIds: [] },
]

describe('de qué planilla salen los sugeridos', () => {
  it('la de la misma faena', () => {
    expect(rosterSourceOf(sheets, 'f1')?.id).toBe('a')
  })

  it('sin planilla en esa faena, la que más gente llevaba', () => {
    expect(rosterSourceOf(sheets, 'f9')?.id).toBe('b')
  })

  it('una planilla sin nadie no sugiere nada', () => {
    expect(rosterSourceOf([sheets[2]], 'f3')).toBe(null)
    expect(rosterSourceOf([], 'f1')).toBe(null)
    expect(rosterSourceOf(null, 'f1')).toBe(null)
  })
})

describe('quiénes se sugieren', () => {
  const workers = [
    { id: 'w1', name: 'Rosa Pérez', rut: '11111111-1' },
    { id: 'w2', name: 'Ana Díaz', rut: '22222222-2' },
    { id: 'w3', name: 'Luis Soto', rut: '33333333-3' },
  ]

  it('las fichas de quienes estuvieron, por nombre', () => {
    const list = suggestedWorkers(workers, ['w1', 'w2'], new Set())
    expect(list.map((w) => w.name)).toEqual(['Ana Díaz', 'Rosa Pérez'])
  })

  it('quien ya está en la planilla no se sugiere', () => {
    expect(suggestedWorkers(workers, ['w1', 'w2'], new Set(['w2'])).map((w) => w.id)).toEqual(['w1'])
  })

  it('quien no tiene ficha en este teléfono no se sugiere', () => {
    expect(suggestedWorkers(workers, ['w9'], new Set())).toEqual([])
  })

  it('sin nadie que sugerir, la lista queda vacía', () => {
    expect(suggestedWorkers(workers, [], new Set())).toEqual([])
    expect(suggestedWorkers(null, ['w1'], new Set())).toEqual([])
    expect(suggestedWorkers(workers, ['w1'])).toHaveLength(1)
  })
})

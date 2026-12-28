import { describe, it, expect } from 'vitest'
import { cycleWorkersOf, headerFromCycle, laborsOf, openCycles, placeOfCycle, treeOf } from './attendanceTree'

const cycles = [
  { id: 'c2', faenaId: 'f2', faenaName: 'Santa Ana', subfaenaId: 's2', subfaenaName: 'Cuartel 2', cycleLabel: 'Ciclo 1', status: 'open' },
  { id: 'c1', faenaId: 'f1', faenaName: 'Los Robles', subfaenaId: 's1', subfaenaName: 'Cuartel 1', cycleLabel: 'Ciclo 2', status: 'open' },
  { id: 'c3', faenaId: 'f1', faenaName: 'Los Robles', subfaenaId: 's1', subfaenaName: 'Cuartel 1', cycleLabel: 'Ciclo 1', status: 'closed' },
  { id: 'c4', faenaId: 'f1', faenaName: 'Los Robles', subfaenaId: null, subfaenaName: '', cycleLabel: 'Sin cuartel', status: 'open' },
]

describe('openCycles', () => {
  it('deja solo los abiertos', () => {
    expect(openCycles(cycles).map((c) => c.id)).toEqual(['c2', 'c1', 'c4'])
    expect(openCycles(null)).toEqual([])
  })
})

describe('treeOf', () => {
  it('agrupa por faena y subfaena, ordenado por nombre', () => {
    const tree = treeOf(cycles)
    expect(tree.map((f) => f.name)).toEqual(['Los Robles', 'Santa Ana'])
    const robles = tree[0]
    expect(robles.subfaenas.map((s) => s.name)).toEqual(['', 'Cuartel 1'])
    expect(robles.subfaenas[1].cycles.map((c) => c.cycleLabel)).toEqual(['Ciclo 1', 'Ciclo 2'])
  })

  it('un ciclo sin subfaena cuelga de una subfaena sin id', () => {
    const sinCuartel = treeOf(cycles)[0].subfaenas.find((s) => s.id === '')
    expect(sinCuartel.cycles.map((c) => c.id)).toEqual(['c4'])
  })

  it('un ciclo sin faena no entra al árbol', () => {
    expect(treeOf([{ id: 'x', cycleLabel: 'huérfano' }])).toEqual([])
    expect(treeOf(null)).toEqual([])
  })
})

describe('laborsOf y cycleWorkersOf', () => {
  it('deja fuera lo que no tiene id o RUT', () => {
    expect(laborsOf({ labors: [{ id: 'l1', name: 'Poda' }, { name: 'sin id' }] })).toHaveLength(1)
    expect(cycleWorkersOf({ workers: [{ rut: '1-9' }, { name: 'sin rut' }] })).toHaveLength(1)
  })

  it('un ciclo sin labores ni nómina no rompe', () => {
    expect(laborsOf(null)).toEqual([])
    expect(cycleWorkersOf({})).toEqual([])
  })
})

describe('headerFromCycle', () => {
  it('copia lo que la planilla guarda del ciclo', () => {
    const header = headerFromCycle(cycles[1], { id: 'l1', name: 'Poda' })
    expect(header).toEqual({
      cycleId: 'c1',
      cycleLabel: 'Ciclo 2',
      subfaenaName: 'Cuartel 1',
      laborId: 'l1',
      laborName: 'Poda',
    })
  })

  it('sin ciclo, todo vacío: la planilla se puede abrir igual', () => {
    expect(headerFromCycle(null)).toEqual({
      cycleId: '',
      cycleLabel: '',
      subfaenaName: '',
      laborId: '',
      laborName: '',
    })
  })

  it('sin labor elegida, el ciclo igual se copia', () => {
    expect(headerFromCycle(cycles[1]).laborId).toBe('')
  })
})

describe('placeOfCycle', () => {
  const tree = treeOf(openCycles(cycles))

  it('dice de qué faena y subfaena cuelga un ciclo', () => {
    expect(placeOfCycle(tree, 'c1')).toEqual({ faenaId: 'f1', subfaenaId: 's1' })
    expect(placeOfCycle(tree, 'c4')).toEqual({ faenaId: 'f1', subfaenaId: '' })
  })

  it('un ciclo que no está en el árbol no tiene lugar', () => {
    expect(placeOfCycle(tree, 'c3')).toBe(null)
    expect(placeOfCycle(tree, '')).toBe(null)
    expect(placeOfCycle(null, 'c1')).toBe(null)
  })
})

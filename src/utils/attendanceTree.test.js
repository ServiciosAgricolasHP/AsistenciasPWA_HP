import { describe, it, expect } from 'vitest'
import {
  cycleWorkersOf,
  headerFromPick,
  laborsOf,
  openCycles,
  placeOfCycle,
  subfaenaIdOfSheet,
  treeOf,
} from './attendanceTree'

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

describe('headerFromPick', () => {
  const subfaena = { id: 's1', name: 'Cuartel 1' }

  it('copia lo que la planilla guarda del árbol', () => {
    const header = headerFromPick(subfaena, cycles[1], { id: 'l1', name: 'Poda' })
    expect(header).toEqual({
      subfaenaName: 'Cuartel 1',
      cycleId: 'c1',
      cycleLabel: 'Ciclo 2',
      laborId: 'l1',
      laborName: 'Poda',
    })
  })

  it('sin ciclo, la subfaena elegida igual queda en el encabezado', () => {
    expect(headerFromPick(subfaena, null)).toEqual({
      subfaenaName: 'Cuartel 1',
      cycleId: '',
      cycleLabel: '',
      laborId: '',
      laborName: '',
    })
  })

  it('sin nada elegido, todo vacío: la planilla se puede abrir igual', () => {
    expect(headerFromPick(null, null)).toEqual({
      subfaenaName: '',
      cycleId: '',
      cycleLabel: '',
      laborId: '',
      laborName: '',
    })
  })

  it('sin labor elegida, el ciclo igual se copia', () => {
    expect(headerFromPick(subfaena, cycles[1]).laborId).toBe('')
  })
})

describe('subfaenaIdOfSheet', () => {
  const tree = treeOf(openCycles(cycles))

  it('con ciclo, la subfaena de la que cuelga', () => {
    expect(subfaenaIdOfSheet(tree, { faenaId: 'f1', cycleId: 'c1' })).toBe('s1')
  })

  it('sin ciclo, la que lleva el nombre copiado en el encabezado', () => {
    expect(subfaenaIdOfSheet(tree, { faenaId: 'f1', subfaenaName: 'Cuartel 1' })).toBe('s1')
  })

  it('el nombre se busca dentro de la faena de la planilla', () => {
    expect(subfaenaIdOfSheet(tree, { faenaId: 'f2', subfaenaName: 'Cuartel 1' })).toBe('')
  })

  it('sin ciclo ni nombre, ninguna', () => {
    expect(subfaenaIdOfSheet(tree, { faenaId: 'f1' })).toBe('')
    expect(subfaenaIdOfSheet(tree, null)).toBe('')
    expect(subfaenaIdOfSheet(null, { faenaId: 'f1', subfaenaName: 'Cuartel 1' })).toBe('')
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

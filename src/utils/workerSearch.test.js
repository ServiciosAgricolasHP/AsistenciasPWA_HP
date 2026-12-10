import { describe, it, expect } from 'vitest'
import { searchTerm, searchWorkers, workerByQr, workerByRut, workerLabel } from './workerSearch'

const workers = [
  { id: '11111111-1', rut: '11111111-1', name: 'Ana Inventada', idQr: ['HP0001'] },
  { id: '12345678-5', rut: '12345678-5', name: 'Beto Ficticio', idQr: ['HP0002'] },
  { id: '12345670-K', rut: '12345670-K', name: 'Carla Imaginaria', idQr: [] },
  { id: '12345678-H', rut: '12345678-H', name: 'Dánilo Supuesto', idQr: [] },
]

describe('searchTerm', () => {
  it('le saca los puntos a lo que parece un RUT', () => {
    expect(searchTerm('12.345.678-5')).toBe('12345678-5')
    expect(searchTerm('12345678-k')).toBe('12345678-K')
  })

  it('deja el texto tal cual cuando es un nombre', () => {
    expect(searchTerm(' Ana ')).toBe('Ana')
    expect(searchTerm('S.A.')).toBe('S.A.')
  })
})

describe('searchWorkers', () => {
  it('busca por nombre, sin importar tildes ni mayúsculas', () => {
    expect(searchWorkers(workers, 'ana').map((w) => w.name)).toEqual(['Ana Inventada'])
    expect(searchWorkers(workers, 'DANILO').map((w) => w.name)).toEqual(['Dánilo Supuesto'])
  })

  it('busca por RUT, con puntos o sin ellos', () => {
    expect(searchWorkers(workers, '12.345.678-5').map((w) => w.id)).toEqual(['12345678-5'])
    expect(searchWorkers(workers, '1234567').map((w) => w.id).sort()).toEqual([
      '12345670-K',
      '12345678-5',
      '12345678-H',
    ])
  })

  it('primero los que empiezan con lo escrito', () => {
    const conApellido = [...workers, { id: 'x', rut: '9-9', name: 'Pedro Ana' }]
    expect(searchWorkers(conApellido, 'ana')[0].name).toBe('Ana Inventada')
  })

  it('con menos de dos letras no busca nada', () => {
    expect(searchWorkers(workers, 'a')).toEqual([])
    expect(searchWorkers(workers, '')).toEqual([])
    expect(searchWorkers(null, 'ana')).toEqual([])
  })
})

describe('workerByRut y workerByQr', () => {
  it('encuentra por RUT normalizado', () => {
    expect(workerByRut(workers, '12.345.670-k')?.name).toBe('Carla Imaginaria')
    expect(workerByRut(workers, '99999999-9')).toBe(null)
  })

  it('encuentra por código QR de la empresa, sin distinguir mayúsculas', () => {
    expect(workerByQr(workers, 'hp0002')?.name).toBe('Beto Ficticio')
    expect(workerByQr(workers, '')).toBe(null)
    expect(workerByQr(workers, 'HP9999')).toBe(null)
  })
})

describe('workerLabel', () => {
  it('muestra el nombre y el RUT con puntos', () => {
    expect(workerLabel(workers[1])).toBe('Beto Ficticio · 12.345.678-5')
    expect(workerLabel(null)).toBe('Sin nombre · ')
  })
})

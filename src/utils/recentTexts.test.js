import { describe, it, expect } from 'vitest'
import { pushRecent } from './recentTexts'

describe('pushRecent', () => {
  it('pone el último adelante', () => {
    expect(pushRecent(['a', 'b'], 'c')).toEqual(['c', 'a', 'b'])
  })

  it('no repite, aunque cambien las mayúsculas', () => {
    expect(pushRecent(['Poda', 'b'], 'poda')).toEqual(['poda', 'b'])
  })

  it('guarda como mucho cinco', () => {
    expect(pushRecent(['1', '2', '3', '4', '5'], '6')).toEqual(['6', '1', '2', '3', '4'])
  })

  it('un texto vacío no entra y no rompe la lista', () => {
    expect(pushRecent(['a'], '   ')).toEqual(['a'])
    expect(pushRecent(['a'], null)).toEqual(['a'])
    expect(pushRecent(null, 'a')).toEqual(['a'])
  })

  it('recorta los espacios de los bordes', () => {
    expect(pushRecent([], '  máquinas de frambuesa ')).toEqual(['máquinas de frambuesa'])
  })
})

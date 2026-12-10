import { describe, it, expect } from 'vitest'
import { isLocked, LOCK_MS, pruneLocks } from './scanLock'

describe('el candado del modo ráfaga', () => {
  it('un código recién leído no pasa de nuevo', () => {
    const locks = new Map([['HP-19', 1000]])
    expect(isLocked(locks, 'HP-19', 1500)).toBe(true)
    expect(isLocked(locks, 'HP-20', 1500)).toBe(false)
  })

  it('pasado el candado, el mismo código vuelve a pasar', () => {
    const locks = new Map([['HP-19', 1000]])
    expect(isLocked(locks, 'HP-19', 1000 + LOCK_MS)).toBe(false)
  })

  it('pruneLocks bota los vencidos y deja los vigentes', () => {
    const locks = new Map([
      ['viejo', 0],
      ['nuevo', 9000],
    ])
    expect([...pruneLocks(locks, 10_000).keys()]).toEqual(['nuevo'])
  })

  it('sin candados no rompe', () => {
    expect(isLocked(null, 'HP-19', 1)).toBe(false)
    expect(pruneLocks(null, 1).size).toBe(0)
  })
})

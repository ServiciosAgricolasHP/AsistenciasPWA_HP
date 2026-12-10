import { describe, it, expect } from 'vitest'
import { dateLabel, localIsoDate } from './dates'

describe('localIsoDate', () => {
  it('da la fecha local, no la de UTC', () => {
    // 23:30 en Chile sigue siendo el día 10, aunque en UTC ya sea el 11.
    expect(localIsoDate(new Date(2026, 11, 10, 23, 30))).toBe('2026-12-10')
    expect(localIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('devuelve vacío si no es una fecha', () => {
    expect(localIsoDate('cualquier cosa')).toBe('')
  })
})

describe('dateLabel', () => {
  it('escribe el día y el mes en español', () => {
    expect(dateLabel('2026-12-10')).toBe('jueves 10 de diciembre')
    expect(dateLabel('2026-01-01')).toBe('jueves 1 de enero')
  })

  it('devuelve vacío si no tiene forma de fecha', () => {
    expect(dateLabel('10-12-2026')).toBe('')
    expect(dateLabel('')).toBe('')
    expect(dateLabel(null)).toBe('')
  })
})

import { describe, it, expect } from 'vitest'
import { dateLabel, localIsoDate, shiftDate } from './dates'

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

describe('shiftDate', () => {
  it('corre la fecha en días, para atrás y para adelante', () => {
    expect(shiftDate('2026-03-10', 1)).toBe('2026-03-11')
    expect(shiftDate('2026-03-10', -1)).toBe('2026-03-09')
    expect(shiftDate('2026-03-10', 0)).toBe('2026-03-10')
  })

  it('cruza el mes y el año', () => {
    expect(shiftDate('2026-01-31', 1)).toBe('2026-02-01')
    expect(shiftDate('2026-01-01', -1)).toBe('2025-12-31')
    expect(shiftDate('2024-02-28', 1)).toBe('2024-02-29')
  })

  it('sin una fecha válida devuelve vacío', () => {
    expect(shiftDate('', 1)).toBe('')
    expect(shiftDate('10-03-2026', 1)).toBe('')
    expect(shiftDate(null, 1)).toBe('')
  })
})

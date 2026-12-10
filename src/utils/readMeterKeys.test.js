import { describe, it, expect } from 'vitest'
import {
  screenOf,
  collectionPathOf,
  describeQuery,
  billedReads,
  emptyBuffer,
  isEmptyBuffer,
  addRead,
  addVisit,
  addWrite,
  addTime,
  mergeBuffers,
  meterEnabled,
  encodeKey,
  toIncrements,
} from './readMeterKeys'

describe('screenOf', () => {
  it('quita la base y cambia los ids por :id', () => {
    expect(screenOf('/AsistenciasPWA_HP/hoy')).toBe('/hoy')
    expect(screenOf('/AsistenciasPWA_HP')).toBe('/')
    expect(screenOf('/AsistenciasPWA_HP/')).toBe('/')
    expect(screenOf('/AsistenciasPWA_HP/planilla/2026-12-10__f1__u1')).toBe('/planilla/:id')
    expect(screenOf('/AsistenciasPWA_HP/x/AbCdEfGhIj0123456789')).toBe('/x/:id')
  })

  it('deja las rutas con palabras', () => {
    expect(screenOf('/AsistenciasPWA_HP/login')).toBe('/login')
    expect(screenOf('/otra/ruta', '/AsistenciasPWA_HP')).toBe('/otra/ruta')
  })

  it('el id de una planilla no deja ver la faena ni el uid del supervisor', () => {
    expect(screenOf('/AsistenciasPWA_HP/planilla/2026-12-10__f1__u1')).not.toContain('u1')
  })
})

describe('collectionPathOf y describeQuery', () => {
  it('la ruta de una subcolección no lleva el id del documento', () => {
    expect(collectionPathOf('attendanceSheets/abc/entries')).toBe('attendanceSheets/:id/entries')
    expect(collectionPathOf('harvestWorkers')).toBe('harvestWorkers')
  })

  it('describe filtros, orden y límite sin valores', () => {
    expect(
      describeQuery({
        collection: 'attendanceSheets',
        filters: [['date', '==']],
        order: ['updatedAt'],
        limit: 5,
      }),
    ).toBe('attendanceSheets · date == · orden updatedAt · límite')
    expect(describeQuery({ collection: 'users', doc: true })).toBe('users · doc')
    expect(describeQuery({ collection: 'groupLeader' })).toBe('groupLeader')
  })
})

describe('billedReads', () => {
  it('cobra un documento por cada uno, y uno si viene vacía', () => {
    expect(billedReads('query', 500)).toBe(500)
    expect(billedReads('query', 0)).toBe(1)
    expect(billedReads('doc', 0)).toBe(1)
  })

  it('un conteo cobra uno por cada mil', () => {
    expect(billedReads('count', 0)).toBe(1)
    expect(billedReads('count', 1000)).toBe(1)
    expect(billedReads('count', 11506)).toBe(12)
  })
})

describe('la cuenta acumulada', () => {
  const fresh = () => emptyBuffer({ date: '2026-12-10', userId: 'u1' })

  it('suma lecturas, aciertos de caché, visitas y escrituras por hora y pantalla', () => {
    const b = fresh()
    expect(isEmptyBuffer(b)).toBe(true)
    addRead(b, { hour: 7, screen: '/hoy', query: 'harvestWorkers · orden updatedAt', docs: 310 })
    addRead(b, { hour: 7, screen: '/hoy', query: 'harvestWorkers · orden updatedAt', docs: 310, cacheHit: true })
    addRead(b, { hour: 7, screen: '/hoy', query: 'harvestWorkers · orden updatedAt', docs: 1 })
    addVisit(b, { hour: 7, screen: '/hoy' })
    addWrite(b, { hour: 14, screen: '/hoy', collection: 'attendanceSheets/:id/entries' })
    expect(b.reads['07']['/hoy']['harvestWorkers · orden updatedAt']).toEqual({
      requests: 2,
      docs: 311,
      cacheHits: 1,
      cacheDocs: 310,
    })
    expect(b.visits).toEqual({ '07': { '/hoy': 1 } })
    expect(b.writes).toEqual({ 14: { '/hoy': { 'attendanceSheets/:id/entries': 1 } } })
    expect(isEmptyBuffer(b)).toBe(false)
  })

  it('junta dos cuentas sumando hoja por hoja', () => {
    const a = fresh()
    const b = fresh()
    addRead(a, { hour: 7, screen: '/hoy', query: 'q', docs: 2 })
    addRead(b, { hour: 7, screen: '/hoy', query: 'q', docs: 3 })
    addRead(b, { hour: 10, screen: '/hoy', query: 'q', docs: 1 })
    b.opens = 1
    mergeBuffers(a, b)
    expect(a.reads['07']['/hoy'].q).toEqual({ requests: 2, docs: 5 })
    expect(a.reads['10']['/hoy'].q).toEqual({ requests: 1, docs: 1 })
    expect(a.opens).toBe(1)
  })

  it('arma las sumas sin puntos ni barras en las claves y sin secciones vacías', () => {
    const b = fresh()
    addRead(b, { hour: 7, screen: '/planilla/:id', query: 'a.b', docs: 4 })
    b.opens = 2
    const inc = (n) => ({ inc: n })
    expect(toIncrements(b, inc)).toEqual({
      reads: { '07': { '%2Fplanilla%2F:id': { 'a%2Eb': { requests: { inc: 1 }, docs: { inc: 4 } } } } },
      opens: { inc: 2 },
    })
    expect(decodeURIComponent(encodeKey('/x/1.5%'))).toBe('/x/1.5%')
  })
})

describe('meterEnabled', () => {
  it('registra solo encendido y hasta la fecha, inclusive', () => {
    expect(meterEnabled(null, '2026-12-10')).toBe(false)
    expect(meterEnabled({ enabled: false }, '2026-12-10')).toBe(false)
    expect(meterEnabled({ enabled: true }, '2026-12-10')).toBe(true)
    expect(meterEnabled({ enabled: true, until: '2026-12-10' }, '2026-12-10')).toBe(true)
    expect(meterEnabled({ enabled: true, until: '2026-12-09' }, '2026-12-10')).toBe(false)
  })
})

describe('el tiempo en pantalla', () => {
  it('suma segundos por hora y pantalla, y viaja con las demás sumas', () => {
    const b = emptyBuffer({ date: '2026-12-10', userId: 'u1' })
    addTime(b, { hour: 7, screen: '/hoy', seconds: 15 })
    addTime(b, { hour: 7, screen: '/hoy', seconds: 15 })
    expect(b.time).toEqual({ '07': { '/hoy': 30 } })
    expect(isEmptyBuffer(b)).toBe(false)
    const other = emptyBuffer({ date: '2026-12-10', userId: 'u1' })
    addTime(other, { hour: 7, screen: '/hoy', seconds: 15 })
    mergeBuffers(b, other)
    expect(b.time['07']['/hoy']).toBe(45)
    expect(toIncrements(b, (n) => n)).toEqual({ time: { '07': { '%2Fhoy': 45 } } })
  })
})

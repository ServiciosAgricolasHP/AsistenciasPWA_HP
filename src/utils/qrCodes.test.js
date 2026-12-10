import { describe, it, expect } from 'vitest'
import { isCompanyCode, ownerFromRoster, prefixOfCode, readQr, runOfCarnetQr } from './qrCodes'

describe('prefixOfCode e isCompanyCode', () => {
  it('el prefijo es lo que va antes del primer guion', () => {
    expect(prefixOfCode('HP-19')).toBe('HP')
    expect(prefixOfCode('xx-0123')).toBe('XX')
    expect(prefixOfCode('sin guion')).toBe('')
    expect(prefixOfCode('-5')).toBe('')
  })

  it('reconoce la forma del código de la empresa', () => {
    expect(isCompanyCode('HP-19')).toBe(true)
    expect(isCompanyCode('hp-0123')).toBe(true)
    expect(isCompanyCode('12345678-5')).toBe(false)
    expect(isCompanyCode('HP19')).toBe(false)
  })
})

describe('runOfCarnetQr', () => {
  const URL = 'https://portal.sidiv.registrocivil.cl/docstatus?RUN=12345678-5&type=CEDULA&serial=123&mrz=456'

  it('saca el RUN de la URL del Registro Civil', () => {
    expect(runOfCarnetQr(URL)).toBe('12345678-5')
  })

  it('no le importa el orden de los parámetros ni las mayúsculas', () => {
    expect(runOfCarnetQr('https://x/y?type=CEDULA&run=12345678-5')).toBe('12345678-5')
    expect(runOfCarnetQr('https://otro.host/z?RuN=12.345.678-5&serial=1')).toBe('12345678-5')
  })

  it('rechaza un RUN con el dígito verificador cambiado', () => {
    expect(runOfCarnetQr('https://x/y?RUN=12345678-9')).toBe('')
  })

  it('devuelve vacío sin RUN', () => {
    expect(runOfCarnetQr('https://x/y?serial=123')).toBe('')
    expect(runOfCarnetQr('')).toBe('')
    expect(runOfCarnetQr(null)).toBe('')
  })
})

describe('readQr', () => {
  it('distingue el carnet del código de la empresa', () => {
    expect(readQr('https://x?RUN=12345678-5&serial=9')).toEqual({ kind: 'idCard', rut: '12345678-5' })
    expect(readQr('HP-19')).toEqual({ kind: 'companyQr', code: 'HP-19' })
  })

  it('acepta un QR que trae el RUT pelado', () => {
    expect(readQr('12.345.678-5')).toEqual({ kind: 'idCard', rut: '12345678-5' })
  })

  it('lo que no reconoce queda como desconocido', () => {
    expect(readQr('cualquier cosa')).toEqual({ kind: 'unknown' })
    expect(readQr('')).toEqual({ kind: 'unknown' })
  })

  it('no guarda el serial ni el mrz del carnet', () => {
    const leido = readQr('https://x?RUN=12345678-5&serial=SECRETO&mrz=SECRETO')
    expect(JSON.stringify(leido)).not.toContain('SECRETO')
  })
})

describe('ownerFromRoster', () => {
  const prefixes = [
    { id: 'HP', padron: { 'HP-19': { rut: '12345678-5', name: 'Beto Ficticio', groupLeader: 'CHILENOS' } } },
  ]

  it('resuelve el código con el padrón de su prefijo', () => {
    expect(ownerFromRoster(prefixes, 'HP-19')).toEqual({
      workerId: '12345678-5',
      rut: '12345678-5',
      name: 'Beto Ficticio',
      groupLeader: 'CHILENOS',
    })
  })

  it('no distingue mayúsculas en el prefijo ni en el código', () => {
    expect(ownerFromRoster(prefixes, 'hp-19')?.name).toBe('Beto Ficticio')
  })

  it('un código que el padrón no tiene no es de nadie', () => {
    expect(ownerFromRoster(prefixes, 'HP-99')).toBe(null)
    expect(ownerFromRoster(prefixes, 'ZZ-1')).toBe(null)
    expect(ownerFromRoster([], 'HP-19')).toBe(null)
  })
})

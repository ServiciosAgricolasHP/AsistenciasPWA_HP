import { describe, it, expect } from 'vitest'
import { resolveScan } from './scanResolve'

const workers = [
  { id: '12345678-5', rut: '12345678-5', name: 'Beto Ficticio', idQr: ['HP-19'] },
  { id: '11111111-1', rut: '11111111-1', name: 'Ana Inventada', idQr: [] },
]
const prefixes = [{ id: 'HP', padron: { 'HP-19': { rut: '12345678-5', name: 'Beto Ficticio' } } }]
const base = { workers, prefixes, alreadyIn: new Set() }

describe('resolveScan', () => {
  it('el QR del carnet agrega a la persona, con el método idCard', () => {
    const r = resolveScan({ ...base, text: 'https://x?RUN=12345678-5&serial=9' })
    expect(r.status).toBe('added')
    expect(r.entry.workerId).toBe('12345678-5')
    expect(r.entry.idMethod).toBe('idCard')
    expect('qrCode' in r.entry).toBe(false)
  })

  it('el QR de la empresa lo resuelve el padrón y guarda el código como constancia', () => {
    const r = resolveScan({ ...base, text: 'HP-19' })
    expect(r.status).toBe('added')
    expect(r.entry.workerId).toBe('12345678-5')
    expect(r.entry.idMethod).toBe('companyQr')
    expect(r.entry.qrCode).toBe('HP-19')
  })

  it('no guarda el serial ni el mrz del carnet', () => {
    const r = resolveScan({ ...base, text: 'https://x?RUN=12345678-5&serial=SECRETO&mrz=SECRETO' })
    expect(JSON.stringify(r)).not.toContain('SECRETO')
  })

  it('quien ya está en la planilla no se agrega de nuevo', () => {
    const r = resolveScan({ ...base, alreadyIn: new Set(['12345678-5']), text: 'HP-19' })
    expect(r.status).toBe('already')
    expect(r.entry).toBe(undefined)
  })

  it('un carnet sin ficha bajada avisa y no agrega', () => {
    const r = resolveScan({ ...base, text: 'https://x?RUN=12345670-K' })
    expect(r.status).toBe('noOwner')
    expect(r.rut).toBe('12345670-K')
    expect(r.entry).toBe(undefined)
  })

  it('un código que no está en el padrón avisa', () => {
    expect(resolveScan({ ...base, text: 'HP-99' }).status).toBe('noOwner')
  })

  it('un QR cualquiera no hace nada', () => {
    const r = resolveScan({ ...base, text: 'https://www.ejemplo.cl' })
    expect(r.status).toBe('unknown')
    expect(r.entry).toBe(undefined)
  })

  it('un carnet con el dígito verificador cambiado no pasa como RUT válido', () => {
    expect(resolveScan({ ...base, text: 'https://x?RUN=12345678-9' }).status).toBe('unknown')
  })
})

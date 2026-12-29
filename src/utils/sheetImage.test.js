import { describe, it, expect } from 'vitest'
import { fileNameOf, pagesOf, PAGE_ROWS, shortId, slug, stampLabel } from './sheetImage'

const people = (n) => Array.from({ length: n }, (_, i) => ({ workerId: `w${i + 1}` }))

describe('pagesOf', () => {
  it('reparte las filas en páginas de 25, como la hoja de papel', () => {
    const pages = pagesOf(people(60))
    expect(pages.map((p) => p.rows.length)).toEqual([25, 25, 10])
    expect(pages.every((p) => p.of === 3)).toBe(true)
  })

  it('numera de corrido entre páginas', () => {
    const pages = pagesOf(people(30))
    expect(pages[0].rows[0].n).toBe(1)
    expect(pages[0].rows[PAGE_ROWS - 1].n).toBe(25)
    expect(pages[1].rows[0].n).toBe(26)
  })

  it('una planilla sin nadie igual tiene una página', () => {
    expect(pagesOf([])).toEqual([{ page: 1, of: 1, rows: [] }])
  })

  it('25 personas caben en una sola página', () => {
    expect(pagesOf(people(25))).toHaveLength(1)
  })
})

describe('shortId', () => {
  it('es la faena y el principio del uid del supervisor', () => {
    expect(shortId('2026-12-10__f1__abc123defghi')).toBe('f1 · abc123')
  })

  it('un id que no es de una planilla no da nada', () => {
    expect(shortId('cualquier-cosa')).toBe('')
  })
})

describe('slug', () => {
  it('saca los acentos y los espacios', () => {
    expect(slug('Fundo Los Añañucas')).toBe('fundo-los-ananucas')
  })
})

describe('fileNameOf', () => {
  it('lleva la fecha y el lugar', () => {
    expect(fileNameOf({ date: '2026-12-10', name: 'Cuartel El Olivo' })).toBe(
      'planilla-2026-12-10-cuartel-el-olivo.png',
    )
  })

  it('con varias páginas dice cuál es', () => {
    expect(fileNameOf({ date: '2026-12-10', name: 'Olivo', page: 2, of: 3 })).toBe(
      'planilla-2026-12-10-olivo-2de3.png',
    )
  })

  it('sin nombre del lugar usa el id de la faena', () => {
    expect(fileNameOf({ date: '2026-12-10', faenaId: 'f1' })).toBe('planilla-2026-12-10-f1.png')
  })
})

describe('stampLabel', () => {
  it('es la fecha y la hora del teléfono', () => {
    expect(stampLabel(new Date(2026, 11, 10, 14, 5))).toBe('2026-12-10 14:05')
  })
})

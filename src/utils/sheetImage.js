// El reparto de la planilla en páginas y los nombres de los archivos de la
// imagen que se comparte. Sin React ni Firestore.

import { localIsoDate } from './dates'
import { localTime, parseSheetId } from './attendanceSheet'

// Las filas que entran en una página. Es la medida de la hoja de papel que la
// imagen reemplaza: 25 filas impresas.
export const PAGE_ROWS = 25

// Las páginas de la imagen, cada una con sus filas ya numeradas de corrido.
// Una planilla sin nadie da una página vacía: la imagen del encabezado y el
// pie igual sirve.
export function pagesOf(rows) {
  const list = rows || []
  const total = Math.max(1, Math.ceil(list.length / PAGE_ROWS))
  const pages = []
  for (let page = 0; page < total; page += 1) {
    const slice = list.slice(page * PAGE_ROWS, (page + 1) * PAGE_ROWS)
    pages.push({
      page: page + 1,
      of: total,
      rows: slice.map((entry, i) => ({ n: page * PAGE_ROWS + i + 1, entry })),
    })
  }
  return pages
}

// El id corto de la planilla: la faena y el principio del uid del supervisor.
// Con la fecha, que la imagen ya muestra, alcanza para encontrar el registro.
export function shortId(id) {
  const parts = parseSheetId(id)
  if (!parts) return ''
  return `${parts.faenaId} · ${parts.supervisorUid.slice(0, 6)}`
}

// Un texto como pedazo de nombre de archivo: sin acentos, sin espacios y sin
// nada que un sistema de archivos trate aparte.
export function slug(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// El nombre del archivo de una página: la fecha y el lugar con el que se
// comparte. Varias páginas llevan cuál es.
export function fileNameOf({ date, name, faenaId, page = 1, of = 1 }) {
  const who = slug(name) || slug(faenaId) || 'planilla'
  const which = of > 1 ? `-${page}de${of}` : ''
  return `planilla-${date || ''}-${who}${which}.png`
}

// Cuándo se generó la imagen, para rastrearla hasta el registro.
export function stampLabel(date = new Date()) {
  return `${localIsoDate(date)} ${localTime(date)}`
}

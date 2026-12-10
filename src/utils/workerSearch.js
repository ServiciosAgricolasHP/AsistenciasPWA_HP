// Buscar a una persona en la copia de `harvestWorkers`, por nombre o por RUT.

import { formatRutForDisplay, normalizeRut } from './rutUtils'

// Sin tildes y en minúscula, para comparar lo que se escribe con lo guardado.
const fold = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()

// Lo que se escribe en el buscador: si parece un RUT se le sacan los puntos,
// como en TeRRa, así pegar "12.345.678-5" encuentra a la persona.
export function searchTerm(input) {
  const raw = String(input ?? '').trim()
  return /^[\d.\s]+[-]?[\dkKbBhH]?$/.test(raw) ? raw.replace(/[.\s]/g, '').toUpperCase() : raw
}

// Hasta `max` fichas que calzan, las que empiezan con lo escrito primero.
export function searchWorkers(workers, input, max = 20) {
  const term = searchTerm(input)
  if (term.length < 2) return []
  const needle = fold(term)
  const hits = []
  for (const w of workers || []) {
    const name = fold(w?.name)
    const rut = normalizeRut(w?.rut)
    const nameAt = name.indexOf(needle)
    const rutAt = rut.indexOf(term.toUpperCase())
    if (nameAt < 0 && rutAt < 0) continue
    hits.push({ worker: w, rank: nameAt === 0 || rutAt === 0 ? 0 : 1, name: w?.name || '' })
  }
  return hits
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, 'es'))
    .slice(0, max)
    .map((h) => h.worker)
}

// La ficha de un RUT, comparando normalizado.
export function workerByRut(workers, rut) {
  const clean = normalizeRut(rut)
  return (workers || []).find((w) => normalizeRut(w?.rut) === clean) || null
}

// La ficha de un código QR de la empresa, que la ficha guarda en `idQr`.
export function workerByQr(workers, code) {
  const clean = String(code ?? '').trim().toUpperCase()
  if (!clean) return null
  return (workers || []).find((w) => (w?.idQr || []).some((q) => String(q).toUpperCase() === clean)) || null
}

// Cómo se muestra una persona en la lista: el nombre y el RUT con puntos.
export const workerLabel = (w) => `${w?.name || 'Sin nombre'} · ${formatRutForDisplay(w?.rut)}`

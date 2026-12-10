// Los dos códigos QR que esta app lee.
//
// 1. El **QR de la empresa** es texto plano `PREFIJO-NNNN` ("HP-19"). El
//    prefijo es la cosecha, y el padrón de ese prefijo dice de quién es hoy.
//    Un código no es la identidad de nadie: son desechables y se reutilizan,
//    así que el mismo código pudo ser de otra persona antes. Se guarda como
//    constancia de **cómo** se identificó, nunca como quién es.
// 2. El **QR del carnet chileno** es una URL del Registro Civil con `RUN=`.
//    Se toma solo el RUN: ni `serial` ni `mrz` entran a la asistencia, que son
//    datos del documento y no del día de trabajo.

import { normalizeRut, validateRut } from './rutUtils'

// Lo que va antes del primer guion, la misma convención del escáner.
// Copiado de `src/utils/qrCodes.js` de TeRRaAdmin.
export const prefixOfCode = (code) => {
  const raw = String(code || '').trim().toUpperCase()
  const cut = raw.indexOf('-')
  return cut > 0 ? raw.slice(0, cut) : ''
}

// Si el texto leído tiene forma de código de la empresa.
export const isCompanyCode = (text) => /^[A-Z]{1,6}-\d{1,6}$/.test(String(text || '').trim().toUpperCase())

// El RUN de la URL del carnet, normalizado, o "" si no hay uno válido.
// Tolerante con el orden de los parámetros, con las mayúsculas y con un host
// distinto: lo único que importa es el parámetro RUN.
export function runOfCarnetQr(text) {
  const raw = String(text || '').trim()
  if (!raw) return ''
  const m = /[?&#]run=([^&#\s]+)/i.exec(raw) || /^run=([^&#\s]+)/i.exec(raw)
  if (!m) return ''
  const rut = normalizeRut(decodeURIComponent(m[1]))
  return validateRut(rut) ? rut : ''
}

// Qué se leyó: `{ kind: "companyQr", code }`, `{ kind: "idCard", rut }` o
// `{ kind: "unknown" }`. Es lo que decide cómo se busca a la persona.
export function readQr(text) {
  const raw = String(text || '').trim()
  const rut = runOfCarnetQr(raw)
  if (rut) return { kind: 'idCard', rut }
  if (isCompanyCode(raw)) return { kind: 'companyQr', code: raw.toUpperCase() }
  // Un QR que trae el RUT pelado también sirve: lo usan algunas credenciales.
  const bare = normalizeRut(raw)
  if (validateRut(bare)) return { kind: 'idCard', rut: bare }
  return { kind: 'unknown' }
}

// Quién es hoy el dueño de un código, según el padrón de su prefijo. En el
// padrón el `rut` es el id de la ficha.
export function ownerFromRoster(prefixes, code) {
  const prefix = prefixOfCode(code)
  if (!prefix) return null
  const doc = (prefixes || []).find((p) => String(p?.id || '').toUpperCase() === prefix)
  const entry = doc?.padron?.[String(code).trim().toUpperCase()]
  if (!entry?.rut) return null
  return { workerId: entry.rut, rut: entry.rut, name: entry.name || '', groupLeader: entry.groupLeader || '' }
}

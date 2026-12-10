// Helpers de RUT: aceptan el RUT chileno y el identificador de extranjero (7 a
// 9 dígitos terminados en -B o -H).
//
// `-B` y `-H` son identificadores internos: no dicen nada de la situación
// migratoria de nadie y no se infiere ni se guarda nada de eso.
//
// Copiado de `src/utils/rutUtils.js` de TeRRaAdmin: es el mismo contrato que
// usa el resto del sistema para guardar y comparar un RUT.

const FOREIGN_SUFFIX = /^[BH]$/

export function normalizeRut(value) {
  if (!value) return ''
  return String(value).replace(/[.\s]/g, '').toUpperCase()
}

export function isForeignRut(rut) {
  const r = normalizeRut(rut)
  return /^(\d{7,9})-([BH])$/.test(r)
}

function computeChileanDv(numStr) {
  let sum = 0
  let mul = 2
  for (let i = numStr.length - 1; i >= 0; i--) {
    sum += Number(numStr[i]) * mul
    mul = mul === 7 ? 2 : mul + 1
  }
  const rem = 11 - (sum % 11)
  if (rem === 11) return '0'
  if (rem === 10) return 'K'
  return String(rem)
}

export function validateRut(value) {
  const r = normalizeRut(value)
  if (!r) return false

  // Extranjero: 7 a 9 dígitos + -B o -H, sin módulo 11.
  const foreign = r.match(/^(\d{7,9})-([BH])$/)
  if (foreign) return FOREIGN_SUFFIX.test(foreign[2])

  // Chileno: 1 a 8 dígitos + -DV (0–9 o K).
  const chilean = r.match(/^(\d{1,8})-([0-9K])$/)
  if (!chilean) return false
  return computeChileanDv(chilean[1]) === chilean[2]
}

export function formatRutForDisplay(value) {
  const r = normalizeRut(value)
  if (!r) return ''
  const m = r.match(/^(\d+)-([0-9KBH])$/)
  if (!m) return r
  const [, num, dv] = m
  const withDots = num.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${withDots}-${dv}`
}

export function cleanRutForStorage(value) {
  return normalizeRut(value)
}

// "rut" o "foreign", que es como queda `idType` en una asistencia.
export function idTypeOf(rut) {
  return isForeignRut(rut) ? 'foreign' : 'rut'
}

// En qué está un RUT que se está escribiendo:
// - "ok": válido;
// - "badDv": tiene forma de RUT pero el dígito verificador no calza, que es
//   el error de transcripción típico al copiar de una hoja;
// - "incomplete": todavía no tiene forma de RUT.
export function rutState(value) {
  const r = normalizeRut(value)
  if (!r) return 'incomplete'
  if (validateRut(r)) return 'ok'
  return /^\d{1,9}-[0-9KBH]$/.test(r) ? 'badDv' : 'incomplete'
}

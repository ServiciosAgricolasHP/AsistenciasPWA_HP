// Fecha de calendario (`YYYY-MM-DD`) en la hora local del teléfono.
// `toISOString()` la da en UTC: en Chile, desde las 20 o 21 h ya es el día
// siguiente, y la planilla quedaría con la fecha de mañana. Devuelve "" si la
// fecha no es válida.
//
// Copiado de `src/utils/dates.js` de TeRRaAdmin.
export function localIsoDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

// La fecha `YYYY-MM-DD` corrida en días, para pasar de un día al otro sin
// pasar por UTC. Devuelve "" si la fecha no es válida.
export function shiftDate(iso, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''))
  if (!m) return ''
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  if (Number.isNaN(d.getTime())) return ''
  d.setDate(d.getDate() + days)
  return localIsoDate(d)
}

const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

// "miércoles 10 de diciembre", desde una fecha `YYYY-MM-DD`. Se arma a mano y
// no con `toLocaleDateString`, que depende del idioma del teléfono.
export function dateLabel(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''))
  if (!m) return ''
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  if (Number.isNaN(d.getTime())) return ''
  return `${DAYS[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`
}

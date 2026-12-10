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

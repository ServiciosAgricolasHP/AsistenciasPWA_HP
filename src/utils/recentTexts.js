// Los últimos textos que escribió este teléfono, para ofrecerlos como botones
// y no tipear de nuevo. No estandarizan nada ni viajan al servidor: la labor
// del día no tiene un nombre canónico y nadie tiene que calzar con una lista.

export const MAX_RECENT = 5

// `text` adelante, sin repetirlo (comparando sin distinguir mayúsculas) y
// dejando como mucho `max`.
export function pushRecent(list, text, max = MAX_RECENT) {
  const clean = String(text ?? '').trim()
  const current = Array.isArray(list) ? list : []
  if (!clean) return current
  const rest = current.filter((t) => String(t).toLowerCase() !== clean.toLowerCase())
  return [clean, ...rest].slice(0, max)
}

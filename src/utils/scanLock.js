// El candado del modo ráfaga: la cámara lee el mismo código muchas veces por
// segundo, así que un código recién leído se ignora por unos segundos. Sin
// esto, un QR que queda frente al lente cuenta decenas de veces.

export const LOCK_MS = 4000

// Los códigos leídos hace menos de `lockMs`, sin los que ya vencieron.
export function pruneLocks(locks, now, lockMs = LOCK_MS) {
  const out = new Map()
  for (const [code, at] of locks || []) {
    if (now - at < lockMs) out.set(code, at)
  }
  return out
}

// Si este código pasa: no pasa si se leyó hace menos de `lockMs`.
export function isLocked(locks, code, now, lockMs = LOCK_MS) {
  const at = locks?.get(code)
  return at !== undefined && now - at < lockMs
}

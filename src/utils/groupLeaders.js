// La lista de líderes de grupo (`groupLeader`), por nombre. En el papel es la
// fila "PERSONAL (grupo de)".
//
// Copiado de `src/utils/groupLeaders.js` de TeRRaAdmin: los líderes se
// comparan como texto en mayúsculas ("CHILENOS", "EXTRANJEROS") y quedan
// fuera de la corrección de mayúsculas a propósito.

export const normalizeLeader = (s) => String(s || '').trim().toUpperCase()

// El nombre de un líder de la lista: `name` o, en los documentos viejos,
// `nombre` o el id.
export const leaderNameOf = (d) => normalizeLeader(d?.name || d?.nombre || d?.id)

// Los nombres de los líderes habilitados, sin repetir y en orden alfabético.
// Con dos documentos del mismo nombre, basta uno habilitado.
export function enabledLeaderNames(leaders) {
  const map = new Map()
  for (const d of leaders || []) {
    const name = leaderNameOf(d)
    if (name) map.set(name, map.get(name) || d.habilitado === true)
  }
  return [...map]
    .filter(([, on]) => on)
    .map(([name]) => name)
    .sort()
}

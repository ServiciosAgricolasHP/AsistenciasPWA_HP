// El árbol que el supervisor recorre para elegir dónde pasar lista:
// faena → subfaena → ciclo, armado desde la copia de `attendanceCycles`.
// Ningún monto entra acá: la proyección no los trae.

const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es')

// Solo los ciclos abiertos, que son en los que se pasa lista.
export function openCycles(cycles) {
  return (cycles || []).filter((c) => c?.status === 'open')
}

// Las faenas con sus subfaenas y sus ciclos, ordenadas por nombre. Un ciclo
// sin subfaena cuelga de una subfaena sin id, que la pantalla muestra sin
// título.
export function treeOf(cycles) {
  const faenas = new Map()
  for (const cycle of cycles || []) {
    if (!cycle?.faenaId) continue
    if (!faenas.has(cycle.faenaId)) {
      faenas.set(cycle.faenaId, { id: cycle.faenaId, name: cycle.faenaName || '', subfaenas: new Map() })
    }
    const faena = faenas.get(cycle.faenaId)
    const subId = cycle.subfaenaId || ''
    if (!faena.subfaenas.has(subId)) {
      faena.subfaenas.set(subId, { id: subId, name: cycle.subfaenaName || '', cycles: [] })
    }
    faena.subfaenas.get(subId).cycles.push(cycle)
  }
  return [...faenas.values()]
    .map((f) => ({
      ...f,
      subfaenas: [...f.subfaenas.values()]
        .map((s) => ({ ...s, cycles: [...s.cycles].sort((a, b) => String(a.cycleLabel || '').localeCompare(String(b.cycleLabel || ''), 'es')) }))
        .sort(byName),
    }))
    .sort(byName)
}

// Las labores de un ciclo, ya sin precios: solo id, nombre y tipo.
export function laborsOf(cycle) {
  return (cycle?.labors || []).filter((l) => l?.id)
}

// Dónde cuelga un ciclo en el árbol: la faena y la subfaena que lo llevan. Es
// lo que deja preseleccionarlo al corregir una planilla, que guarda el id del
// ciclo y no el de su subfaena.
export function placeOfCycle(tree, cycleId) {
  if (!cycleId) return null
  for (const faena of tree || []) {
    for (const subfaena of faena.subfaenas || []) {
      if ((subfaena.cycles || []).some((c) => c?.id === cycleId)) {
        return { faenaId: faena.id, subfaenaId: subfaena.id }
      }
    }
  }
  return null
}

// La nómina del ciclo: con quiénes se contaba. Es lo que deja marcar a alguien
// `absent`, porque hay una lista con la cual comparar.
export function cycleWorkersOf(cycle) {
  return (cycle?.workers || []).filter((w) => w?.rut)
}

// Lo que se copia del árbol al encabezado de la planilla, para que la imagen
// no dependa de volver a leer el árbol. El nombre de la subfaena sale de la
// subfaena elegida y no del ciclo: el ciclo es opcional, y la planilla igual
// es de una subfaena cuando se deja sin ciclo.
export function headerFromPick(subfaena, cycle, labor) {
  return {
    subfaenaName: subfaena?.name || '',
    cycleId: cycle?.id || '',
    cycleLabel: cycle?.cycleLabel || '',
    laborId: labor?.id || '',
    laborName: labor?.name || '',
  }
}

// La subfaena de una planilla dentro del árbol: la del ciclo y, sin ciclo, la
// que lleva el nombre copiado en el encabezado. Es lo que deja
// preseleccionarla al corregir una planilla, que guarda el nombre y no el id.
export function subfaenaIdOfSheet(tree, sheet) {
  const byCycle = placeOfCycle(tree, sheet?.cycleId)
  if (byCycle) return byCycle.subfaenaId
  const name = String(sheet?.subfaenaName || '')
  if (!name) return ''
  const faena = (tree || []).find((f) => f.id === sheet?.faenaId) || null
  return (faena?.subfaenas || []).find((s) => s.name === name)?.id || ''
}

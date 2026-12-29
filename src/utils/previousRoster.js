// De qué planilla salen los sugeridos al agregar a alguien a mano y quiénes
// son: la gente que estuvo la última vez. Sin React ni Firestore.

// Cuántos días hacia atrás se busca la última planilla. Con tres, un lunes
// encuentra la del sábado.
export const ROSTER_DAYS_BACK = 3

// La planilla de la que salen los sugeridos: la de la misma faena y, si ese
// día no hubo ninguna ahí, la que más gente llevaba. Una planilla sin nadie no
// sugiere nada, así que no corta la búsqueda.
export function rosterSourceOf(sheets, faenaId) {
  const withPeople = (sheets || []).filter((s) => (s?.workerIds || []).length > 0)
  if (!withPeople.length) return null
  const sameFaena = withPeople.filter((s) => s.faenaId === faenaId)
  const pool = sameFaena.length ? sameFaena : withPeople
  return [...pool].sort((a, b) => b.workerIds.length - a.workerIds.length)[0]
}

// Las fichas de los sugeridos que todavía no están en la planilla, por nombre.
// Quien ya no tenga ficha bajada a este teléfono no se sugiere: el nombre y el
// RUT con los que se registra la asistencia salen de la ficha.
export function suggestedWorkers(workers, workerIds, alreadyIn) {
  const wanted = new Set(workerIds || [])
  return (workers || [])
    .filter((w) => w?.id && wanted.has(w.id) && !alreadyIn?.has(w.id))
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es'))
}

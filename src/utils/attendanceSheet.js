// El modelo de una planilla de asistencia y de las asistencias que lleva
// adentro, sin React ni Firestore. El documento que se escribe sale de acá.

import { dateLabel, localIsoDate } from './dates'
import { idTypeOf, normalizeRut } from './rutUtils'
import { toTitleName, unshout } from './textCase'
import { isAdminRole } from './userAccounts'

// El separador del id, el mismo que usa TeRRa en los ids compuestos.
export const SEP = '__'

// Los estados de una asistencia. `absent` solo tiene sentido cuando hay con
// quién comparar: la nómina del ciclo.
export const STATES = ['present', 'late', 'earlyLeave', 'absent']
export const STATE_LABELS = {
  present: 'Presente',
  late: 'Atrasado',
  earlyLeave: 'Se retiró',
  absent: 'Ausente',
}

// Cómo se identificó a la persona.
export const ID_METHODS = ['idCard', 'companyQr', 'manual']
// Cómo se identificó a la persona, en pantalla y en la imagen: es la
// constancia que en el papel ocupaba la columna FIRMA.
export const ID_METHOD_LABELS = {
  idCard: 'QR carnet',
  companyQr: 'QR empresa',
  manual: 'A mano',
}

// `{fecha}__{faenaId}__{uid}`. Que termine en el uid de quien escribe es lo
// que impide pisar la planilla de otra persona, y la regla lo revisa sin leer
// el documento. La faena y no el ciclo: el ciclo es opcional y puede
// corregirse, la faena es lo que siempre hay.
export function sheetId(date, faenaId, supervisorUid) {
  return [date, faenaId, supervisorUid].join(SEP)
}

// Las tres piezas de un id, o null si no las tiene. Un id con un `__` de más
// no es una planilla: se rechaza entero, como hace la regla.
export function parseSheetId(id) {
  const parts = String(id || '').split(SEP)
  if (parts.length !== 3 || parts.some((p) => !p)) return null
  const [date, faenaId, supervisorUid] = parts
  return { date, faenaId, supervisorUid }
}

// Si la planilla es de quien tiene la sesión, con la misma cuenta que hace la
// regla de Firestore.
export function isMySheet(id, uid) {
  return parseSheetId(id)?.supervisorUid === uid && !!uid
}

const text = (value) => (value == null ? '' : String(value).trim())

// Quién puede escribir en una planilla: su supervisor mientras está abierta, y
// una cuenta de oficina siempre, también cerrada y de otro supervisor. Es lo
// mismo que aplican las reglas.
export function canEditSheet({ id, uid, role, status }) {
  if (isAdminRole(role)) return true
  return isMySheet(id, uid) && status !== 'closed'
}

// "HH:MM", o "" si no lo es.
export function timeText(value) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text(value))
  if (!m) return ''
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return ''
  return `${String(h).padStart(2, '0')}:${m[2]}`
}

// La hora del teléfono como "HH:MM", que es con lo que se propone el horario
// de ingreso.
export function localTime(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// Las horas extra del grupo: un número mayor que cero, o null cuando no hay.
// La coma separa los decimales, como en Chile y como las escribe el teclado
// del teléfono ("1,5").
export function hoursOf(value) {
  const clean = text(value).replace(',', '.')
  const n = Number(clean)
  if (!clean || !Number.isFinite(n) || n <= 0) return null
  return n
}

// Lo que se puede corregir del encabezado, con las mayúsculas ya arregladas.
// La faena no está: es parte del id de la planilla y la regla rechaza
// cambiarla.
// - `transportName` es el nombre del conductor, un nombre de registro;
// - `laborText` es la labor del día escrita a mano, que no se normaliza: pasa
//   por `unshout`, que la corrige solo si viene entera en mayúsculas. No hay
//   catálogo ni lista: lo que la hace entendible es quién la manda y lo que
//   escribió, y eso queda en `supervisorName` y `groupLeader`, al lado.
export function editableHeaderOf(form) {
  return {
    cycleId: text(form.cycleId),
    laborId: text(form.laborId),
    subfaenaName: text(form.subfaenaName),
    cycleLabel: text(form.cycleLabel),
    laborName: text(form.laborName),
    groupLeader: text(form.groupLeader),
    transportName: toTitleName(text(form.transportName)),
    laborText: unshout(text(form.laborText)),
    startTime: timeText(form.startTime),
    endTime: timeText(form.endTime),
    overtimeHours: hoursOf(form.overtimeHours),
    notes: unshout(text(form.notes)),
  }
}

// El encabezado con el que nace la planilla: lo que se corrige, más la faena.
export function sheetHeaderOf(form) {
  return { faenaName: text(form.faenaName), ...editableHeaderOf(form) }
}

// Lo que cambió entre dos encabezados, con la forma que guarda la auditoría:
// un campo por cada cosa distinta, con el valor anterior y el nuevo. Un campo
// que no estaba cuenta como vacío.
export function headerChangesOf(before, after) {
  const changes = {}
  for (const field of Object.keys(after || {})) {
    const from = (before || {})[field] ?? ''
    const to = after[field] ?? ''
    if (String(from) === String(to)) continue
    changes[field] = { from, to }
  }
  return changes
}

// Lo que le falta al encabezado para poder empezar, o null. La faena es lo
// único sin lo cual no hay planilla: el ciclo puede no estar abierto y la
// labor puede no tener nombre.
export function headerProblem(form) {
  if (!text(form.faenaId)) return 'Elige la faena.'
  if (form.startTime && !timeText(form.startTime)) return 'El horario de ingreso tiene que ser HH:MM.'
  if (form.endTime && !timeText(form.endTime)) return 'El horario de salida tiene que ser HH:MM.'
  return null
}

// Una asistencia, como queda guardada. `deviceAt` lo pone quien llama (la
// hora del teléfono, que sin señal es la única real) y `serverAt` lo pone
// Firestore.
export function entryOf({ workerId, rut, name, idMethod, qrCode, state = 'present', workerRequestId }) {
  const clean = normalizeRut(rut)
  return {
    workerId: text(workerId),
    rut: clean,
    name: text(name),
    idType: idTypeOf(clean),
    idMethod: ID_METHODS.includes(idMethod) ? idMethod : 'manual',
    state: STATES.includes(state) ? state : 'present',
    ...(qrCode ? { qrCode: text(qrCode) } : {}),
    ...(workerRequestId ? { workerRequestId } : {}),
  }
}

// La labor de una persona: la suya si se le asignó otra, y si no la del
// encabezado, que es la de todo el grupo.
export function laborOfEntry(entry, sheet) {
  return text(entry?.laborText) || text(sheet?.laborText)
}

// La labor que se le asigna a alguien, con las mismas mayúsculas que la del
// encabezado. Vacía es la del encabezado, así que la del grupo no se repite
// dentro de cada persona.
export function entryLaborOf(value, sheet) {
  const labor = unshout(text(value))
  return labor === text(sheet?.laborText) ? '' : labor
}

// Las labores que hay en la planilla, sin repetir y sin contar las anuladas.
// La del encabezado va primera cuando alguien la tiene; las demás, en orden
// alfabético. Con más de una, la planilla muestra de quién es cada cual.
export function laborsOfSheet(entries, sheet) {
  const header = text(sheet?.laborText)
  const used = new Set()
  for (const entry of entries || []) {
    if (entry?.voidedAt) continue
    const labor = laborOfEntry(entry, sheet)
    if (labor) used.add(labor)
  }
  const rest = [...used].filter((l) => l !== header).sort((a, b) => a.localeCompare(b, 'es'))
  return used.has(header) ? [header, ...rest] : rest
}

// Cuánta gente hay en cada labor, sin las anuladas: es lo que suma el pie de
// la planilla cuando hay más de una.
export function countsByLabor(entries, sheet) {
  const counts = new Map()
  for (const entry of entries || []) {
    if (entry?.voidedAt) continue
    const labor = laborOfEntry(entry, sheet)
    if (labor) counts.set(labor, (counts.get(labor) || 0) + 1)
  }
  return laborsOfSheet(entries, sheet)
    .filter((labor) => counts.has(labor))
    .map((labor) => ({ labor, count: counts.get(labor) }))
}

// Cuántas hay de cada estado, sin contar las anuladas: es lo que se guarda en
// `counts` y lo que se muestra al cerrar.
export function countsOf(entries) {
  const counts = { present: 0, late: 0, earlyLeave: 0, absent: 0 }
  for (const e of entries || []) {
    if (e?.voidedAt) continue
    if (counts[e?.state] !== undefined) counts[e.state] += 1
  }
  return counts
}

// Quiénes están en la planilla, sin las anuladas: `workerIds` del documento,
// que es lo que deja avisar "ya está en otra planilla de hoy" sin leer las
// asistencias de las demás.
export function workerIdsOf(entries) {
  return (entries || []).filter((e) => e?.workerId && !e.voidedAt).map((e) => e.workerId)
}

// Los milisegundos de un `Timestamp`, venga del SDK o de una copia que pasó
// por el almacenamiento, donde queda como `{ seconds, nanoseconds }`.
export function millisOf(value) {
  return value?.toMillis?.() ?? (typeof value?.seconds === 'number' ? value.seconds * 1000 : 0)
}

// La hora de un `Timestamp` como "HH:MM" en el teléfono. `deviceAt` es la
// hora real del hecho, y es la que se muestra y la que sale en la imagen.
export function clockOf(value) {
  const ms = millisOf(value)
  if (!ms) return ''
  return localTime(new Date(ms))
}

// A partir de acá, la diferencia entre la hora del teléfono y la del servidor
// es que la asistencia se tomó sin señal y subió después.
export const OFFLINE_GAP_MS = 2 * 60_000

// Lo que hay que decir cuando una asistencia se tomó sin señal: cuándo subió.
// No se esconde, es justo lo que un registro de asistencia tiene que poder
// explicar. Mientras la escritura sigue encolada no hay `serverAt`, así que
// tampoco hay nada que contar todavía.
export function uploadGapText(entry) {
  const device = millisOf(entry?.deviceAt)
  const server = millisOf(entry?.serverAt)
  if (!device || !server || server - device < OFFLINE_GAP_MS) return ''
  return `Registrada sin señal, subió a las ${localTime(new Date(server))}`
}

// Las asistencias en el orden en que se muestran: por nombre. La pantalla y la
// imagen usan este mismo orden, así la imagen es lo que se ve.
export function sortedEntries(entries) {
  return [...(entries || [])].sort((a, b) =>
    String(a?.name || '').localeCompare(String(b?.name || ''), 'es'),
  )
}

// Las planillas de un día en el orden en que se listan: por faena y, dentro de
// una faena, por supervisor. El orden se arma acá y no en la consulta, así la
// lectura no necesita un índice compuesto.
export function sheetsInOrder(sheets) {
  return [...(sheets || [])].sort(
    (a, b) =>
      text(a?.faenaName || a?.faenaId).localeCompare(text(b?.faenaName || b?.faenaId), 'es') ||
      text(a?.supervisorName).localeCompare(text(b?.supervisorName), 'es'),
  )
}

// Dónde es la planilla: la faena y la subfaena. Es el lugar entero, que es lo
// que lleva la imagen, porque es la constancia del día.
export function placeName(sheet) {
  return [text(sheet?.faenaName), text(sheet?.subfaenaName)].filter(Boolean).join(' · ')
}

// Con qué nombre se comparte la planilla: la subfaena, que es como se conoce
// el lugar donde se trabaja, y la faena cuando no hay subfaena.
export function shareName(sheet) {
  return text(sheet?.subfaenaName) || text(sheet?.faenaName)
}

// El texto que acompaña a la imagen al compartirla: qué es, dónde es y qué
// día. Lo que falta no deja un separador suelto.
export function shareTitleOf(sheet) {
  return ['Planilla de asistencia', shareName(sheet), dateLabel(sheet?.date)].filter(Boolean).join(' · ')
}

// La fecha de hoy en el teléfono, que es la de la planilla.
export const todayOf = () => localIsoDate()

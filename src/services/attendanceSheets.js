import { collection, doc, query, serverTimestamp, Timestamp, where } from 'firebase/firestore'
import { db } from '../firebase'
import { getDoc, getDocs, setDoc, updateDoc, writeBatch } from './readMeter'
import { trackWrite } from './pendingWrites'
import { countsOf, sheetId, workerIdsOf } from '../utils/attendanceSheet'

export const SHEETS = 'attendanceSheets'
export const ENTRIES = 'entries'

export const sheetRef = (id) => doc(db, SHEETS, id)
export const entriesRef = (id) => collection(db, SHEETS, id, ENTRIES)

// Una escritura con la app sin señal queda encolada: Firestore la aplica en la
// caché al tiro y su promesa **no se resuelve hasta que vuelve la red**. Por
// eso ninguna pantalla espera estas promesas para seguir; se guardan solo para
// que un error llegue a la consola. Lo pendiente se ve con
// `metadata.hasPendingWrites`.
function fireAndForget(promise) {
  trackWrite(promise).catch((err) => console.warn('[asistencia] escritura pendiente o rechazada:', err))
}

const docOf = (snap) => (snap.exists() ? { id: snap.id, ...snap.data() } : null)

export async function getSheet(id) {
  return docOf(await getDoc(sheetRef(id)))
}

// Las planillas de hoy de quien tiene la sesión. Los dos filtros van en la
// consulta porque la regla los evalúa sobre cada documento: sin
// `supervisorUid` la lectura se rechaza entera.
export async function listMySheetsOfDay(date, uid) {
  const snap = await getDocs(
    query(collection(db, SHEETS), where('date', '==', date), where('supervisorUid', '==', uid)),
  )
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

// Las planillas de un día, de todos los supervisores. Una cuenta de oficina
// las lee todas; a una de terreno la regla le rechaza la consulta sin el
// filtro por `supervisorUid`.
export async function listSheetsOfDay(date) {
  const snap = await getDocs(query(collection(db, SHEETS), where('date', '==', date)))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

// Abre la planilla del día: si ya existe la devuelve, y si no la crea. El id
// es determinístico, así que volver a entrar el mismo día en la misma faena
// cae sobre la misma planilla y un doble toque no crea una segunda. Devuelve
// `created` porque solo una planilla nueva deja registro en la auditoría.
export async function openSheet({ date, faenaId, uid, supervisorName, header }) {
  const id = sheetId(date, faenaId, uid)
  const existing = await getSheet(id)
  if (existing) return { sheet: existing, created: false }

  const sheet = {
    ...header,
    date,
    faenaId,
    supervisorUid: uid,
    supervisorName,
    status: 'open',
    workerIds: [],
    counts: { present: 0, late: 0, earlyLeave: 0, absent: 0 },
    createdAt: serverTimestamp(),
    createdBy: uid,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  }
  fireAndForget(setDoc(sheetRef(id), sheet))
  return { sheet: { id, ...sheet }, created: true }
}

// Cambia el encabezado de una planilla abierta. La fecha, la faena y el
// supervisor no se tocan: son el id, y la regla rechaza cambiarlos.
export function updateHeader(id, header, uid) {
  fireAndForget(updateDoc(sheetRef(id), { ...header, updatedAt: serverTimestamp(), updatedBy: uid }))
}

export const entryRef = (id, workerId) => doc(db, SHEETS, id, ENTRIES, workerId)

export async function listEntries(id) {
  const snap = await getDocs(entriesRef(id))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

// El resumen que el documento de la planilla guarda al lado de las
// asistencias: quiénes están y cuántos de cada estado.
const summaryOf = (entries, uid) => ({
  workerIds: workerIdsOf(entries),
  counts: countsOf(entries),
  updatedAt: serverTimestamp(),
  updatedBy: uid,
})

// Escribe la asistencia y, en el **mismo lote**, el resumen de la planilla:
// una sola escritura atómica, que también funciona encolada sin señal.
// `entries` es cómo queda la lista después del cambio.
function writeEntry(id, workerId, patch, entries, uid) {
  const batch = writeBatch(db)
  batch.set(entryRef(id, workerId), patch, { merge: true })
  batch.update(sheetRef(id), summaryOf(entries, uid))
  fireAndForget(batch.commit())
}

// Agrega una persona a la planilla. `deviceAt` es la hora del teléfono, que
// sin señal es la única real; `serverAt` lo pone Firestore y la regla exige
// que sea `request.time`: es la prueba de cuándo llegó el dato.
export function addEntry(id, entry, entries, uid) {
  writeEntry(
    id,
    entry.workerId,
    { ...entry, deviceAt: Timestamp.fromDate(new Date()), serverAt: serverTimestamp() },
    entries,
    uid,
  )
}

// Cambia el estado de alguien que ya está en la planilla. La regla no deja
// tocar `workerId`, `deviceAt`, `serverAt` ni `idMethod`.
export function setEntryState(id, workerId, state, entries, uid) {
  writeEntry(id, workerId, { state }, entries, uid)
}

// Anular es escribir el motivo, no borrar: una asistencia no se elimina.
export function voidEntry(id, workerId, reason, entries, uid) {
  writeEntry(
    id,
    workerId,
    { voidedAt: serverTimestamp(), voidedBy: uid, voidReason: reason },
    entries,
    uid,
  )
}

// Cuántas asistencias se escriben en un mismo lote al asignar una labor. La
// regla de cada asistencia lee el documento de la planilla para saber si
// sigue abierta, y una escritura en lote tiene un tope de lecturas de reglas.
export const LABOR_CHUNK = 10

// La labor de varias personas de una vez: la que se les asignó, o vacía para
// que vuelvan a la del encabezado. Cada lote lleva además el resumen de la
// planilla, así queda con la hora del último cambio.
export function setEntriesLabor(id, workerIds, laborText, entries, uid) {
  const ids = [...new Set(workerIds || [])].filter(Boolean)
  for (let i = 0; i < ids.length; i += LABOR_CHUNK) {
    const batch = writeBatch(db)
    for (const workerId of ids.slice(i, i + LABOR_CHUNK)) {
      batch.set(entryRef(id, workerId), { laborText }, { merge: true })
    }
    batch.update(sheetRef(id), summaryOf(entries, uid))
    fireAndForget(batch.commit())
  }
}

// Cierra la planilla. Desde acá no se vuelve a abrir: la regla solo deja
// escribir mientras `status` es "open", así que corregir una planilla cerrada
// es cosa de la oficina, y queda en la auditoría.
export function closeSheet(id, entries, uid) {
  fireAndForget(
    updateDoc(sheetRef(id), {
      ...summaryOf(entries, uid),
      status: 'closed',
      closedAt: serverTimestamp(),
      closedBy: uid,
    }),
  )
}

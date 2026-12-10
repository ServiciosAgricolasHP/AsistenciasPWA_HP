import { collection, doc, query, serverTimestamp, where } from 'firebase/firestore'
import { db } from '../firebase'
import { getDoc, getDocs, setDoc, updateDoc } from './readMeter'
import { sheetId } from '../utils/attendanceSheet'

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
  promise.catch((err) => console.warn('[asistencia] escritura pendiente o rechazada:', err))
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

// Abre la planilla del día: si ya existe la devuelve, y si no la crea. El id
// es determinístico, así que volver a entrar el mismo día en la misma faena
// cae sobre la misma planilla y un doble toque no crea una segunda.
export async function openSheet({ date, faenaId, uid, supervisorName, header }) {
  const id = sheetId(date, faenaId, uid)
  const existing = await getSheet(id)
  if (existing) return existing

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
  return { id, ...sheet }
}

// Cambia el encabezado de una planilla abierta. La fecha, la faena y el
// supervisor no se tocan: son el id, y la regla rechaza cambiarlos.
export function updateHeader(id, header, uid) {
  fireAndForget(updateDoc(sheetRef(id), { ...header, updatedAt: serverTimestamp(), updatedBy: uid }))
}

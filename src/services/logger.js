import { collection, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'
import { addDoc } from './readMeter'
import { trackWrite } from './pendingWrites'

export const LOGS = 'logs'

// La auditoría de TeRRa, con la misma forma que escribe su `services/logger.js`:
// una fila por mutación, con quién, qué y cuándo. La regla exige que `uid` sea
// el de la sesión.
//
// Acá se anotan solo los hechos del día que la oficina necesita poder
// reconstruir: abrir una planilla, cerrarla y anular una asistencia. Cada
// asistencia no deja log propio: el registro es la asistencia misma, con su
// `serverAt`.
export function writeLog({ action, entity, entityId, uid, email, userName, changes, after, meta }) {
  const promise = addDoc(collection(db, LOGS), {
    uid,
    email: email || '',
    userName: userName || '',
    action,
    entity,
    entityId,
    ...(changes ? { changes } : {}),
    ...(after ? { after } : {}),
    ...(meta ? { meta } : {}),
    timestamp: serverTimestamp(),
  })
  trackWrite(promise).catch((err) => console.warn('[asistencia] log pendiente o rechazado:', err))
}

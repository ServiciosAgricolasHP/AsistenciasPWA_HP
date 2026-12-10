import { collection, doc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'
import { setDoc } from './readMeter'
import { trackWrite } from './pendingWrites'

export const WORKER_REQUESTS = 'workerRequests'

// La solicitud de alta de alguien sin ficha. La oficina la valida y la liga a
// su ficha; mientras tanto su asistencia se registra igual, apuntando acá.
//
// El id se arma en el teléfono y no con `addDoc`: así la asistencia puede
// guardar `workerRequestId` al tiro, aunque la escritura quede encolada
// esperando señal.
export function requestWorker({ rut, name, idMethod, note, sheetId, uid, requestedByName }) {
  const ref = doc(collection(db, WORKER_REQUESTS))
  const promise = setDoc(ref, {
    rut: rut || '',
    name: name || '',
    idMethod: idMethod || 'manual',
    note: note || '',
    sheetId: sheetId || '',
    status: 'pending',
    requestedBy: uid,
    requestedByName: requestedByName || '',
    createdAt: serverTimestamp(),
  })
  trackWrite(promise).catch((err) => console.warn('[asistencia] solicitud pendiente o rechazada:', err))
  return ref.id
}

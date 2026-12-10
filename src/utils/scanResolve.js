// Qué hacer con un QR leído: a quién corresponde y si entra o no a la
// planilla. Es el cálculo del escaneo, separado de la cámara para poder
// probarlo sin ella.

import { entryOf } from './attendanceSheet'
import { ownerFromRoster, readQr } from './qrCodes'
import { workerByRut } from './workerSearch'

// Devuelve `{ status, title, rut?, note?, entry? }`:
// - "added": se reconoció y entra a la planilla, con su `entry` lista;
// - "already": se reconoció pero ya estaba;
// - "noOwner": el QR se leyó pero no corresponde a nadie conocido;
// - "unknown": el QR no es de los que lee esta app.
export function resolveScan({ text, workers, prefixes, alreadyIn }) {
  const read = readQr(text)
  if (read.kind === 'unknown') {
    return { status: 'unknown', title: 'Ese QR no es de los que lee esta app' }
  }

  const owner =
    read.kind === 'idCard' ? workerByRut(workers, read.rut) : ownerFromRoster(prefixes, read.code)

  if (!owner) {
    return {
      status: 'noOwner',
      title: read.kind === 'idCard' ? 'Sin ficha en este teléfono' : 'Ese código no está en el padrón',
      rut: read.rut || '',
      note: 'Agrégalo a mano para pedir el alta.',
    }
  }

  const workerId = owner.id || owner.workerId
  if (alreadyIn?.has(workerId)) {
    return { status: 'already', title: owner.name || 'Sin nombre', rut: owner.rut, note: 'Ya estaba en la planilla' }
  }

  return {
    status: 'added',
    title: owner.name || 'Sin nombre',
    rut: owner.rut,
    note: 'Agregado',
    // El código queda como constancia de cómo se identificó, nunca como
    // quién es: los QR de la empresa se reutilizan.
    entry: entryOf({
      workerId,
      rut: owner.rut,
      name: owner.name,
      idMethod: read.kind,
      qrCode: read.kind === 'companyQr' ? read.code : '',
    }),
  }
}

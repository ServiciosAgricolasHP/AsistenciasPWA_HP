import { createSyncedList } from './syncedList'

// Las cuatro colecciones que esta app lee, cada una guardada en el teléfono y
// puesta al día con una consulta por `updatedAt`. Todas son de solo lectura:
// las escriben TeRRa o sus Cloud Functions.

// El árbol de faenas y ciclos sin montos. Lo escribe la función
// `syncAttendanceCycle`; un documento de `cycles` traería la matriz de precios
// y el margen, y una regla autoriza el documento entero.
export const attendanceCyclesList = createSyncedList({
  name: 'attendanceCycles',
  syncKey: 'attendanceCycles',
  checkCount: true,
})

// La ficha esencial de cada trabajador. Trae datos bancarios, el nombre de
// pago y el correo, que esta app no usa: no se guardan en el teléfono.
export const harvestWorkersList = createSyncedList({
  name: 'harvestWorkers',
  syncKey: 'harvestWorkers',
  fullEveryDays: 30,
  checkCount: true,
  drop: ['bankDetails', 'paymentName', 'email'],
})

// Los padrones de los códigos QR de la empresa: `padron[código]` da
// `{ rut, name, groupLeader }`.
export const qrPrefixesList = createSyncedList({
  name: 'qrPrefixes',
  syncKey: 'qrPrefixes',
  fullEveryDays: 7,
  checkCount: true,
})

// Los líderes de grupo, que en el papel es "PERSONAL (grupo de)".
export const groupLeadersList = createSyncedList({
  name: 'groupLeader',
  syncKey: 'groupLeader',
  fullEveryDays: 7,
  checkCount: true,
})

export const ALL_LISTS = [attendanceCyclesList, harvestWorkersList, qrPrefixesList, groupLeadersList]

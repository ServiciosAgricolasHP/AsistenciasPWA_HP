// Lo que este teléfono recuerda entre un día y otro: los últimos textos que
// escribió su supervisor. Se queda acá y no viaja al servidor.

import { readStored, readStoredJson, writeStored, writeStoredJson } from '../utils/browserStorage'
import { pushRecent } from '../utils/recentTexts'

const KEY = 'asistencia.recent.'

export function recentTexts(field) {
  const saved = readStoredJson(KEY + field, [])
  return Array.isArray(saved) ? saved : []
}

export function rememberText(field, text) {
  writeStoredJson(KEY + field, pushRecent(recentTexts(field), text))
}

// Con qué empresa sale la imagen de la planilla, cuando hay más de una
// configurada.
const COMPANY_KEY = 'asistencia.company'

export function savedCompanyId() {
  return readStored(COMPANY_KEY, '')
}

export function rememberCompany(id) {
  writeStored(COMPANY_KEY, String(id || ''))
}

// Con qué cámara se escanea. Un teléfono con varios lentes atrás no siempre
// abre el bueno, y la elección vale para ese teléfono y no para la cuenta.
const CAMERA_KEY = 'asistencia.camera'

export function savedCameraId() {
  return readStored(CAMERA_KEY, '')
}

export function rememberCamera(deviceId) {
  writeStored(CAMERA_KEY, String(deviceId || ''))
}

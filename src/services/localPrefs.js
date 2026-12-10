// Lo que este teléfono recuerda entre un día y otro: los últimos textos que
// escribió su supervisor. Se queda acá y no viaja al servidor.

import { readStoredJson, writeStoredJson } from '../utils/browserStorage'
import { pushRecent } from '../utils/recentTexts'

const KEY = 'asistencia.recent.'

export function recentTexts(field) {
  const saved = readStoredJson(KEY + field, [])
  return Array.isArray(saved) ? saved : []
}

export function rememberText(field, text) {
  writeStoredJson(KEY + field, pushRecent(recentTexts(field), text))
}

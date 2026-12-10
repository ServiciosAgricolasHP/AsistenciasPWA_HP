// Lo que la cámara de este teléfono entrega y lo que deja controlar, en
// palabras. Sale de `getSettings()` y `getCapabilities()` del track de video:
// lo que no aparece en las capacidades no se puede pedir, y entre un teléfono y
// otro cambia.

const NONE = {}
const NO_CAMERAS = []

const FOCUS = {
  continuous: 'continuo',
  'single-shot': 'un disparo',
  manual: 'a mano',
  none: 'fijo',
}

const NOT_OFFERED = 'no lo ofrece'

const number = (value) => String(Math.round(value * 100) / 100)

// Un rango de las capacidades (`{ min, max, step }`), o que no está.
export function rangeText(range) {
  if (typeof range?.min !== 'number' || typeof range?.max !== 'number') return NOT_OFFERED
  if (range.min === range.max) return number(range.min)
  return `${number(range.min)} a ${number(range.max)}`
}

export function resolutionText(settings = NONE) {
  const { width, height } = settings
  return width && height ? `${width} × ${height}` : 'no la informa'
}

// Los modos de enfoque que soporta, en palabras.
export function focusText(modes) {
  if (!Array.isArray(modes) || modes.length === 0) return NOT_OFFERED
  return modes.map((mode) => FOCUS[mode] || mode).join(', ')
}

// Los controles que importan para leer un QR de cerca. `pointsOfInterest` es
// apuntar el enfoque a un punto de la imagen, que es justo donde va el cuadro.
export function controlRows(capabilities = NONE) {
  return [
    { name: 'Enfoque', value: focusText(capabilities.focusMode) },
    { name: 'Distancia de enfoque', value: rangeText(capabilities.focusDistance) },
    {
      name: 'Punto de enfoque',
      value: capabilities.pointsOfInterest ? 'sí' : NOT_OFFERED,
    },
    { name: 'Zoom', value: rangeText(capabilities.zoom) },
    { name: 'Linterna', value: capabilities.torch ? 'sí' : NOT_OFFERED },
  ]
}

// El informe en texto, para mandarlo por mensaje cuando un teléfono no enfoca.
export function reportLines(report = NONE) {
  const camera = report.camera || NONE
  const cameras = report.cameras || NO_CAMERAS
  return [
    `Decodificador: ${report.decoder || 'ninguno'}`,
    `Cámara abierta: ${camera.label || 'sin etiqueta'}`,
    `Resolución: ${resolutionText(camera.settings)}`,
    ...controlRows(camera.capabilities).map((row) => `${row.name}: ${row.value}`),
    `Cámaras del teléfono: ${cameras.map((one) => `${one.name} (${one.label || 'sin etiqueta'})`).join(' · ') || 'ninguna'}`,
  ]
}

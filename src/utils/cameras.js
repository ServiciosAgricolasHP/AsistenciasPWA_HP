// Cuál de las cámaras del teléfono se abre para leer un QR.
//
// Un teléfono con varios lentes atrás los expone todos y
// `facingMode: 'environment'` no dice cuál: el navegador puede entregar el gran
// angular, que es de foco fijo y no enfoca un carnet de cerca. De la etiqueta
// de cada cámara sale cuál es la principal.
//
// Las etiquetas las escribe el sistema y no están normalizadas: Android dice
// "camera2 0, facing back" y el iPhone "Back Camera" o "Back Ultra Wide
// Camera". Mientras nadie le haya dado permiso a la cámara llegan vacías, y
// ahí el orden en que vienen es lo único que hay.

const NONE = []

const FRONT = /facing front|front camera|frontal/i
const BACK = /facing back|back camera|rear|trasera/i

// Un lente que no es el principal. En Android el nombre no lo dice y lo delata
// el número: `camera2 0` y `camera2 1` son las principales de cada lado y de
// ahí para arriba van los lentes extra. En el iPhone la cámara que junta varios
// lentes ("Dual Wide", "Triple") cambia de lente sola, así que tampoco es la
// que se quiere para leer de cerca.
const EXTRA = /ultra|tele|macro|depth|profund|monochrome|wide|dual|triple/i

export const isFrontCamera = (label) => FRONT.test(String(label || ''))

export const isBackCamera = (label) => BACK.test(String(label || ''))

// El número que Android le pone a cada cámara, o `null` si la etiqueta no lo
// trae.
export function cameraIndex(label) {
  const found = String(label || '').match(/camera2?\s+(\d+)/i)
  return found ? Number(found[1]) : null
}

export function isExtraLens(label) {
  const index = cameraIndex(label)
  return EXTRA.test(String(label || '')) || (index !== null && index > 1)
}

// Un nombre corto, para el botón que cambia de cámara.
export function cameraName(label, n = 0) {
  const text = String(label || '')
  if (/ultra/i.test(text)) return 'Gran angular'
  if (/tele/i.test(text)) return 'Teleobjetivo'
  if (/macro/i.test(text)) return 'Macro'
  if (/depth|profund/i.test(text)) return 'Profundidad'
  if (isFrontCamera(text)) return 'Adelante'
  return n > 1 ? `Atrás ${n}` : 'Atrás'
}

// Primero la principal de atrás, después los otros lentes de atrás y al final
// la de adelante, que no sirve para leer un carnet pero se puede elegir a mano
// en un teléfono que etiqueta mal sus cámaras.
const rank = (camera) => (camera.front ? 2 : 0) + (camera.extra ? 1 : 0)

const byPreference = (a, b) => rank(a) - rank(b) || (a.index ?? 99) - (b.index ?? 99)

// Las cámaras entre las que se puede elegir, la mejor primero.
export function pickableCameras(devices = NONE) {
  let backs = 0
  const described = devices
    .filter((device) => device?.kind === 'videoinput')
    .map((device) => {
      const label = device.label || ''
      const front = isFrontCamera(label)
      if (!front) backs += 1
      return {
        deviceId: device.deviceId || '',
        label,
        name: cameraName(label, front ? 0 : backs),
        front,
        extra: isExtraLens(label),
        index: cameraIndex(label),
      }
    })
  return described.sort(byPreference)
}

// La que la app abre sola.
export const mainCamera = (devices) => pickableCameras(devices)[0]?.deviceId || ''

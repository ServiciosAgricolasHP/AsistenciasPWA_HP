// La cámara, para leer los QR. Dos caminos, y el segundo no es opcional:
// `BarcodeDetector` existe en Chrome de Android, pero **Safari de iPhone no lo
// tiene**, así que ahí se usa ZXing, que se carga recién al abrir la cámara.
//
// Se decodifica solo el cuadro que la pantalla dibuja (`scanBoxOf`), no la
// imagen entera: así el QR del carnet se lee de cerca, sin tener que encuadrar
// el carnet completo, y no entra un código que quedó al borde de la pantalla.
//
// Cuál cámara se abre se elige acá y no lo decide el navegador: un teléfono con
// varios lentes atrás los expone todos y el gran angular no enfoca de cerca
// (`utils/cameras.js`).
//
// La cámara exige HTTPS. En el teléfono, `localhost` también cuenta como
// seguro; una IP de la red local, no.

import { attempt } from '../utils/attempt'
import { pickableCameras } from '../utils/cameras'
import { scanBoxOf } from '../utils/scanBox'

// Cuántas veces por segundo se intenta decodificar. Más seguido no se lee más
// rápido y calienta el teléfono.
const SCAN_FPS = 10

export const hasCamera = () => !!navigator.mediaDevices?.getUserMedia

export const isSecure = () => window.isSecureContext

// Se pide la mayor resolución que dé, sin exigirla: el QR del carnet mide unos
// 15 mm y, con los 640 × 480 que varios navegadores dan por defecto, dentro del
// cuadro queda con muy pocos puntos para decodificar. Sin una cámara elegida se
// pide la de atrás, la que sea.
function videoOf(deviceId) {
  const size = { width: { ideal: 1920 }, height: { ideal: 1080 } }
  if (deviceId) return { ...size, deviceId: { exact: deviceId } }
  return { ...size, facingMode: { ideal: 'environment' } }
}

// Las cámaras que este teléfono deja usar, la principal de atrás primero. Las
// etiquetas aparecen recién cuando alguien le dio permiso a la cámara: antes
// llegan vacías y el orden es lo único que hay.
export async function listCameras() {
  const devices = await navigator.mediaDevices?.enumerateDevices?.()
  return pickableCameras(devices || [])
}

// Abre la cámara pedida. Un `deviceId` guardado puede ya no existir —el iPhone
// los cambia en cada sesión—, y entonces se abre la que el navegador elija.
async function openStream(deviceId) {
  if (deviceId) {
    const { value } = await attempt(() =>
      navigator.mediaDevices.getUserMedia({ video: videoOf(deviceId) }),
    )
    if (value) return value
  }
  return navigator.mediaDevices.getUserMedia({ video: videoOf('') })
}

// Con qué se decodifica en este teléfono: el detector del navegador si trae QR,
// y si no ZXing.
export async function decoderName() {
  if ('BarcodeDetector' in window) {
    const formats = await window.BarcodeDetector.getSupportedFormats().catch(() => [])
    if (formats.includes('qr_code')) return 'BarcodeDetector'
  }
  return 'ZXing'
}

// Las dos devuelven el texto leído, o vacío.
async function decoderOf() {
  if ((await decoderName()) === 'BarcodeDetector') {
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
    return async (canvas) => {
      const codes = await detector.detect(canvas).catch(() => [])
      return codes.find((code) => code?.rawValue)?.rawValue || ''
    }
  }
  const { BrowserQRCodeReader } = await import('@zxing/browser')
  const reader = new BrowserQRCodeReader()
  // ZXing lanza cuando no encuentra nada, que es lo normal en casi todos los
  // cuadros: por eso pasa por `attempt` y un error no es noticia.
  return async (canvas) => {
    const { value } = await attempt(() => reader.decodeFromCanvas(canvas))
    return value?.getText?.() || ''
  }
}

// Qué cámara quedó abierta y qué controles soporta. `getCapabilities` no existe
// en todos los navegadores y lo que no aparece ahí no se puede pedir.
function cameraOf(track) {
  return {
    deviceId: track?.getSettings?.().deviceId || '',
    label: track?.label || '',
    settings: track?.getSettings?.() || {},
    capabilities: track?.getCapabilities?.() || {},
  }
}

// Lo que este teléfono ofrece de verdad: sus cámaras, lo que entregó la que se
// abrió y con qué se decodifica. Prende la cámara, mira y la apaga.
export async function cameraReport(deviceId) {
  const stream = await openStream(deviceId)
  const report = {
    camera: cameraOf(stream.getVideoTracks()[0]),
    decoder: await decoderName(),
    // Con la cámara abierta las etiquetas ya están.
    cameras: await listCameras(),
  }
  for (const track of stream.getTracks()) track.stop()
  return report
}

// Copia al lienzo el cuadro que se lee. Devuelve si quedó algo que decodificar.
function drawBox(video, canvas, ctx) {
  const box = scanBoxOf(video.videoWidth, video.videoHeight)
  if (!box) return false
  if (canvas.width !== box.side) {
    canvas.width = box.side
    canvas.height = box.side
  }
  ctx.drawImage(video, box.x, box.y, box.side, box.side, 0, 0, box.side, box.side)
  return true
}

async function open(video, onText, deviceId) {
  const stream = await openStream(deviceId)
  video.srcObject = stream
  await video.play()
  // El enfoque continuo, para leer de cerca. Va aparte de `getUserMedia` y
  // pasa por `attempt`: el navegador que no lo soporta sigue escaneando igual.
  for (const track of stream.getVideoTracks()) {
    await attempt(() => track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }))
  }

  const decode = await decoderOf()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  let stopped = false
  let lastAt = 0

  const tick = async (now) => {
    if (stopped) return
    const due = now - lastAt >= 1000 / SCAN_FPS
    if (due && drawBox(video, canvas, ctx)) {
      lastAt = now
      const text = await decode(canvas)
      if (stopped) return
      if (text) onText(text)
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)

  return {
    camera: cameraOf(stream.getVideoTracks()[0]),
    stop: () => {
      stopped = true
      for (const track of stream.getTracks()) track.stop()
      video.srcObject = null
    },
  }
}

// Una sesión de cámara a la vez. Arrancar la cámara toma varios cuadros, y
// dos arranques encimados sobre el mismo `<video>` terminan con el segundo
// apagado por el apagado del primero: el elemento queda sin stream y en negro.
// Por eso cada sesión espera a que la anterior termine de apagarse.
let busy = Promise.resolve()

// Enciende `deviceId` sobre `video` y avisa cada texto leído. Devuelve
// `{ ready, stop }`: `ready` dice qué cámara quedó abierta, y `stop` se puede
// llamar al tiro, incluso antes de que la cámara alcance a prenderse. Apagarla
// al cerrar la pantalla es obligatorio.
export function startScanner(video, onText, deviceId = '') {
  let release
  const mine = new Promise((resolve) => {
    release = resolve
  })
  let stopped = false
  let off = null

  const ready = busy.then(async () => {
    if (stopped) {
      release()
      return null
    }
    try {
      const session = await open(video, onText, deviceId)
      off = session.stop
      return session.camera
    } catch (err) {
      release()
      throw err
    }
  })

  busy = busy.then(() => mine)

  return {
    ready,
    stop: () => {
      if (stopped) return
      stopped = true
      ready.then(
        () => {
          off?.()
          release()
        },
        () => release(),
      )
    },
  }
}

// Un pulso corto cuando se reconoce a alguien: en terreno la pantalla se mira
// poco y con sol no se ve bien.
export function buzz() {
  navigator.vibrate?.(60)
}

// La cámara, para leer los QR. Dos caminos, y el segundo no es opcional:
// `BarcodeDetector` existe en Chrome de Android, pero **Safari de iPhone no lo
// tiene**, así que ahí se usa ZXing, que se carga recién al abrir la cámara.
//
// La cámara exige HTTPS. En el teléfono, `localhost` también cuenta como
// seguro; una IP de la red local, no.

const VIDEO = { facingMode: { ideal: 'environment' } }

export const hasCamera = () => !!navigator.mediaDevices?.getUserMedia

export const isSecure = () => window.isSecureContext

// Lee el QR con el detector del navegador, si lo trae.
async function startNative(video, onText) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: VIDEO })
  video.srcObject = stream
  await video.play()
  const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
  let stopped = false
  const tick = async () => {
    if (stopped) return
    const codes = await detector.detect(video).catch(() => [])
    for (const code of codes) if (code?.rawValue) onText(code.rawValue)
    if (!stopped) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  return () => {
    stopped = true
    for (const track of stream.getTracks()) track.stop()
    video.srcObject = null
  }
}

// El camino de ZXing, que trae su propio decodificador.
async function startZxing(video, onText) {
  const { BrowserQRCodeReader } = await import('@zxing/browser')
  const reader = new BrowserQRCodeReader()
  const controls = await reader.decodeFromVideoDevice(undefined, video, (result) => {
    const text = result?.getText?.()
    if (text) onText(text)
  })
  return () => controls.stop()
}

async function open(video, onText) {
  if ('BarcodeDetector' in window) {
    const formats = await window.BarcodeDetector.getSupportedFormats().catch(() => [])
    if (formats.includes('qr_code')) return startNative(video, onText)
  }
  return startZxing(video, onText)
}

// Una sesión de cámara a la vez. Arrancar la cámara toma varios cuadros, y
// dos arranques encimados sobre el mismo `<video>` terminan con el segundo
// apagado por el apagado del primero: el elemento queda sin stream y en negro.
// Por eso cada sesión espera a que la anterior termine de apagarse.
let busy = Promise.resolve()

// Enciende la cámara sobre `video` y avisa cada texto leído. Devuelve
// `{ ready, stop }`: `stop` se puede llamar al tiro, incluso antes de que la
// cámara alcance a prenderse, y apagarla al cerrar la pantalla es obligatorio.
export function startScanner(video, onText) {
  let release
  const mine = new Promise((resolve) => {
    release = resolve
  })
  let stopped = false
  let off = null

  const ready = busy.then(async () => {
    if (stopped) {
      release()
      return
    }
    try {
      off = await open(video, onText)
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

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ERROR_BOX, GHOST_BTN, WARN_BOX } from '../../components/formStyles'
import { rememberCamera, savedCameraId } from '../../services/localPrefs'
import { hasCamera, isSecure, listCameras, startScanner } from '../../services/scanner'
import { errorText } from '../../utils/errorText'
import { formatRutForDisplay } from '../../utils/rutUtils'
import { SCAN_BOX } from '../../utils/scanBox'
import { isLocked, pruneLocks } from '../../utils/scanLock'

const NONE = []

// Enciende la cámara sobre el `<video>` y avisa cada texto leído. Cambiar de
// cámara la apaga y la vuelve a encender. El candado del modo ráfaga vive acá,
// no en el servicio: la cámara lee el mismo QR muchas veces por segundo.
//
// Lo que se hace con cada lectura pasa por `useEffectEvent`: así el efecto no
// depende de esa función y la cámara no se apaga y se enciende en cada render.
function useCamera(videoRef, deviceId, onText, onOpen, setError) {
  const report = useEffectEvent((text) => onText(text))
  const opened = useEffectEvent((camera) => onOpen(camera))
  const fail = useEffectEvent((message) => setError(message))

  useEffect(() => {
    const video = videoRef.current
    if (!video) return undefined
    const locks = new Map()

    const handle = (text) => {
      const now = Date.now()
      if (isLocked(locks, text, now)) return
      locks.set(text, now)
      for (const [code, at] of pruneLocks(locks, now)) locks.set(code, at)
      report(text)
    }

    const session = startScanner(video, handle, deviceId)
    session.ready.then(
      (camera) => camera && opened(camera),
      (err) => fail(errorText(err, 'No se pudo abrir la cámara.')),
    )

    return () => session.stop()
  }, [videoRef, deviceId])
}

// El modo ráfaga: se escanea uno tras otro sin cerrar la cámara, y lo último
// leído queda grande en pantalla.
export default function ScanPanel({ onCode, last, onClose }) {
  const videoRef = useRef(null)
  const [error, setError] = useState('')
  // La cámara pedida y la que de verdad se abrió, que no son la misma cuando
  // la elegida ya no existe: el iPhone les cambia el id en cada sesión.
  const [deviceId, setDeviceId] = useState(savedCameraId)
  const [openId, setOpenId] = useState('')
  const [cameras, setCameras] = useState(NONE)

  // Las cámaras se piden recién acá: las etiquetas aparecen cuando alguien le
  // dio permiso a la cámara, no antes.
  const onOpen = (camera) => {
    setOpenId(camera.deviceId)
    listCameras().then(setCameras)
  }

  useCamera(videoRef, deviceId, onCode, onOpen, setError)

  // Cuál se está usando: la que se abrió o, si el navegador no dice cuál es, la
  // que se pidió. Sin eso, en un navegador que no la informa el botón cambiaría
  // siempre a la misma.
  const usingId = openId || deviceId
  const inUse = cameras.find((one) => one.deviceId === usingId)

  const nextCamera = () => {
    const at = cameras.findIndex((one) => one.deviceId === usingId)
    const pick = cameras[(at + 1) % cameras.length]
    rememberCamera(pick.deviceId)
    setDeviceId(pick.deviceId)
  }

  if (!hasCamera() || !isSecure()) {
    return (
      <div className="space-y-4">
        <p className={WARN_BOX}>
          {isSecure()
            ? 'Este teléfono no deja usar la cámara desde el navegador.'
            : 'La cámara solo funciona con una dirección segura (https). Agrega a la gente a mano.'}
        </p>
        <button type="button" className={GHOST_BTN} onClick={onClose}>
          Volver
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="relative mx-auto aspect-square w-full max-w-[360px] overflow-hidden rounded-xl bg-black">
        {/* `playsInline` y `muted` son obligatorios: sin ellos iOS abre el
            video en pantalla completa y no deja escanear. */}
        <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
        {/* El cuadro donde va el QR. Mide lo mismo que la zona que se
            decodifica, porque sale de la misma constante: lo que se lee es lo
            que se ve. Lo de afuera se oscurece con una sombra derramada y las
            esquinas marcan dónde apuntar. El blanco y el negro van fijos, no
            del tema: están encima de la imagen de la cámara y no de las
            superficies de la app. */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]"
          style={{ width: `${SCAN_BOX * 100}%` }}
        >
          <span className="absolute left-0 top-0 h-7 w-7 rounded-tl-lg border-l-4 border-t-4 border-white" />
          <span className="absolute right-0 top-0 h-7 w-7 rounded-tr-lg border-r-4 border-t-4 border-white" />
          <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-lg border-b-4 border-l-4 border-white" />
          <span className="absolute bottom-0 right-0 h-7 w-7 rounded-br-lg border-b-4 border-r-4 border-white" />
        </div>
      </div>

      {cameras.length > 1 && (
        <button type="button" className={`${GHOST_BTN} w-full`} onClick={nextCamera}>
          Cámara: {inUse?.name || 'la del teléfono'} · cambiar
        </button>
      )}

      {error && <p className={ERROR_BOX}>{error}</p>}

      <div className="min-h-[72px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-center">
        {last ? (
          <>
            <p className={`text-lg font-medium ${last.ok ? '' : 'text-[var(--color-danger)]'}`}>{last.title}</p>
            {last.rut && <p className="text-sm text-[var(--color-muted)]">{formatRutForDisplay(last.rut)}</p>}
            {last.note && <p className="text-sm text-[var(--color-muted)]">{last.note}</p>}
          </>
        ) : (
          <p className="text-sm text-[var(--color-muted)]">
            Pon el QR dentro del cuadro: el del carnet o el de la empresa. No hace falta que entre el
            carnet entero.
          </p>
        )}
      </div>

      <button type="button" className={GHOST_BTN} onClick={onClose}>
        Listo
      </button>
    </div>
  )
}

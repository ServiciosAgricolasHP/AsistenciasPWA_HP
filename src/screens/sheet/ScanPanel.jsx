import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ERROR_BOX, GHOST_BTN, WARN_BOX } from '../../components/formStyles'
import { hasCamera, isSecure, startScanner } from '../../services/scanner'
import { errorText } from '../../utils/errorText'
import { formatRutForDisplay } from '../../utils/rutUtils'
import { isLocked, pruneLocks } from '../../utils/scanLock'

// Enciende la cámara sobre el `<video>` y avisa cada texto leído. El
// candado del modo ráfaga vive acá, no en el servicio: la cámara lee el mismo
// QR muchas veces por segundo.
//
// Lo que se hace con cada lectura pasa por `useEffectEvent`: así el efecto no
// depende de esa función y la cámara no se apaga y se enciende en cada render.
function useCamera(videoRef, onText, setError) {
  const report = useEffectEvent((text) => onText(text))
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

    const session = startScanner(video, handle)
    session.ready.catch((err) => fail(errorText(err, 'No se pudo abrir la cámara.')))

    return () => session.stop()
  }, [videoRef])
}

// El modo ráfaga: se escanea uno tras otro sin cerrar la cámara, y lo último
// leído queda grande en pantalla.
export default function ScanPanel({ onCode, last, onClose }) {
  const videoRef = useRef(null)
  const [error, setError] = useState('')
  useCamera(videoRef, onCode, setError)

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
      <div className="relative overflow-hidden rounded-xl bg-black">
        {/* `playsInline` y `muted` son obligatorios: sin ellos iOS abre el
            video en pantalla completa y no deja escanear. */}
        <video ref={videoRef} playsInline muted className="h-64 w-full object-cover" />
        <div className="pointer-events-none absolute inset-8 rounded-lg border-2 border-white/70" />
      </div>

      {error && <p className={ERROR_BOX}>{error}</p>}

      <div className="min-h-[72px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-center">
        {last ? (
          <>
            <p className={`text-lg font-medium ${last.ok ? '' : 'text-[var(--color-danger)]'}`}>{last.title}</p>
            {last.rut && <p className="text-sm text-[var(--color-muted)]">{formatRutForDisplay(last.rut)}</p>}
            {last.note && <p className="text-sm text-[var(--color-muted)]">{last.note}</p>}
          </>
        ) : (
          <p className="text-sm text-[var(--color-muted)]">Apunta al QR del carnet o al de la empresa.</p>
        )}
      </div>

      <button type="button" className={GHOST_BTN} onClick={onClose}>
        Listo
      </button>
    </div>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import CameraFacts from './cameraCheck/CameraFacts.jsx'
import CameraList from './cameraCheck/CameraList.jsx'
import ScreenLoader from '../components/ScreenLoader.jsx'
import { ERROR_BOX, GHOST_BTN, PRIMARY_BTN, WARN_BOX } from '../components/formStyles'
import { cameraReport, hasCamera, isSecure } from '../services/scanner'
import { attempt } from '../utils/attempt'
import { reportLines } from '../utils/cameraFacts'
import { errorText } from '../utils/errorText'

const IDLE = { status: 'idle', report: null, error: '' }

// Qué cámaras tiene este teléfono y qué deja controlar de ellas. Está porque un
// teléfono que no enfoca el carnet no se arregla a ciegas: acá se ve con qué
// lente abrió, qué resolución entregó y si ofrece enfoque, zoom o linterna.
export default function CameraCheck() {
  const [state, setState] = useState(IDLE)
  const [copied, setCopied] = useState(false)

  const check = async (deviceId) => {
    setCopied(false)
    setState((s) => ({ ...s, status: 'loading', error: '' }))
    const { value, error } = await attempt(() => cameraReport(deviceId))
    if (error) {
      setState({ ...IDLE, status: 'error', error: errorText(error, 'No se pudo abrir la cámara.') })
      return
    }
    setState({ status: 'ready', report: value, error: '' })
  }

  const copy = async () => {
    const text = reportLines(state.report).join('\n')
    const { error } = await attempt(() => navigator.clipboard.writeText(text))
    setCopied(!error)
  }

  const report = state.report
  const busy = state.status === 'loading'

  return (
    <main className="flex h-full flex-col gap-4 overflow-y-auto p-5">
      <header className="flex items-start justify-between gap-3">
        <h1 className="text-lg font-semibold">La cámara de este teléfono</h1>
        <Link to="/hoy" className={`${GHOST_BTN} flex shrink-0 items-center`}>
          Volver
        </Link>
      </header>

      {(!hasCamera() || !isSecure()) && (
        <p className={WARN_BOX}>
          {isSecure()
            ? 'Este teléfono no deja usar la cámara desde el navegador.'
            : 'La cámara solo funciona con una dirección segura (https).'}
        </p>
      )}

      {state.status === 'idle' && (
        <p className="text-sm text-[var(--color-muted)]">
          Enciende la cámara un momento para ver con qué lente abre y qué puede controlar. No saca
          ninguna foto.
        </p>
      )}

      {busy && <ScreenLoader label="Abriendo la cámara…" />}

      {state.error && <p className={ERROR_BOX}>{state.error}</p>}

      {report && (
        <>
          <CameraFacts camera={report.camera} decoder={report.decoder} />
          <CameraList
            cameras={report.cameras}
            openId={report.camera?.deviceId}
            onTry={check}
            busy={busy}
          />
        </>
      )}

      <div className="mt-auto space-y-2 pt-2">
        <button type="button" className={PRIMARY_BTN} disabled={busy} onClick={() => check('')}>
          {report ? 'Volver a revisar' : 'Revisar la cámara'}
        </button>
        {report && (
          <button type="button" className={`${GHOST_BTN} w-full`} onClick={copy}>
            {copied ? 'Informe copiado' : 'Copiar el informe'}
          </button>
        )}
      </div>
    </main>
  )
}

import { GHOST_BTN } from '../../components/formStyles'

const NONE = []

// Las cámaras del teléfono, la que la app abre sola primero. Cada una se puede
// probar: los lentes no tienen las mismas capacidades, y así se ve cuál enfoca.
export default function CameraList({ cameras = NONE, openId = '', onTry, busy }) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-medium">
        {cameras.length === 1 ? 'Tiene una cámara' : `Tiene ${cameras.length} cámaras`}
      </h2>
      {cameras.map((camera, i) => (
        <div
          key={camera.deviceId || camera.label || i}
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
        >
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {camera.name}
              {i === 0 && <span className="text-[var(--color-muted)]"> · la que abre la app</span>}
              {camera.deviceId && camera.deviceId === openId && (
                <span className="text-[var(--color-accent)]"> · abierta</span>
              )}
            </p>
            <p className="break-all text-xs text-[var(--color-muted)]">
              {camera.label || 'sin etiqueta'}
            </p>
          </div>
          <button
            type="button"
            className={`${GHOST_BTN} shrink-0`}
            disabled={busy || !camera.deviceId}
            onClick={() => onTry(camera.deviceId)}
          >
            Probar
          </button>
        </div>
      ))}
    </section>
  )
}

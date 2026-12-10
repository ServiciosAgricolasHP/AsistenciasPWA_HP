import { useState } from 'react'
import { GHOST_BTN, PRIMARY_BTN, WARN_BOX } from '../../components/formStyles'
import { countsOf, STATE_LABELS } from '../../utils/attendanceSheet'

// Cerrar la planilla: desde el teléfono no se reabre. Antes de cerrarla se
// muestra el resumen, porque es lo último que se puede revisar.
export default function CloseSheet({ entries, onClose, onCancel }) {
  const [busy, setBusy] = useState(false)
  const counts = countsOf(entries)
  const total = Object.values(counts).reduce((n, v) => n + v, 0)

  return (
    <div className="space-y-4">
      <h2 className="text-base font-medium">Cerrar la planilla</h2>

      <ul className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        {Object.entries(counts).map(([state, n]) => (
          <li key={state} className="flex justify-between py-1 text-sm">
            <span className="text-[var(--color-muted)]">{STATE_LABELS[state]}</span>
            <span className="font-medium">{n}</span>
          </li>
        ))}
        <li className="mt-2 flex justify-between border-t border-[var(--color-border)] pt-2 text-sm">
          <span>Total</span>
          <span className="font-medium">{total}</span>
        </li>
      </ul>

      <p className={WARN_BOX}>
        Una vez cerrada no se puede corregir desde el teléfono. Si después falta alguien, avísale a la
        oficina: ahí sí se puede, y queda registrado.
      </p>

      <div className="flex gap-3">
        <button type="button" className={GHOST_BTN} onClick={onCancel} disabled={busy}>
          Volver
        </button>
        <button
          type="button"
          className={PRIMARY_BTN}
          disabled={busy}
          onClick={() => {
            setBusy(true)
            onClose()
          }}
        >
          Cerrar la planilla
        </button>
      </div>
    </div>
  )
}

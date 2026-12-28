import { clockOf, ID_METHOD_LABELS, STATE_LABELS, STATES, uploadGapText } from '../../utils/attendanceSheet'
import { formatRutForDisplay } from '../../utils/rutUtils'

const STATE_STYLE = {
  present: 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
  late: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]',
  earlyLeave: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]',
  absent: 'bg-[var(--color-danger-soft)] text-[var(--color-danger)]',
}

// Una persona en la planilla: quién es, a qué hora quedó registrada, cómo se
// identificó, en qué estado está y, cuando la planilla tiene más de una, en
// qué labor.
export default function EntryRow({ entry, locked, labor, onState, onVoid, onLabor }) {
  const voided = !!entry.voidedAt

  return (
    <li
      className={`rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 ${voided ? 'opacity-60' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`truncate font-medium ${voided ? 'line-through' : ''}`}>{entry.name || 'Sin nombre'}</p>
          <p className="truncate text-sm text-[var(--color-muted)]">
            {formatRutForDisplay(entry.rut)}
            {clockOf(entry.deviceAt) && ` · ${clockOf(entry.deviceAt)}`}
            {entry.idMethod && ` · ${ID_METHOD_LABELS[entry.idMethod]}`}
          </p>
          {labor && <p className="mt-1 truncate text-xs text-[var(--color-muted)]">Labor: {labor}</p>}
          {voided && <p className="mt-1 text-xs text-[var(--color-danger)]">Anulada: {entry.voidReason}</p>}
          {entry.pending && (
            <p className="mt-1 text-xs text-[var(--color-warning)]">Esperando señal para subir</p>
          )}
          {uploadGapText(entry) && (
            <p className="mt-1 text-xs text-[var(--color-muted)]">{uploadGapText(entry)}</p>
          )}
        </div>
      </div>

      {!voided && !locked && (
        <div className="mt-3 flex flex-wrap gap-2">
          {STATES.map((state) => (
            <button
              key={state}
              type="button"
              onClick={() => onState(entry, state)}
              className={`min-h-[36px] rounded-full px-3 text-sm ${
                entry.state === state
                  ? STATE_STYLE[state]
                  : 'border border-[var(--color-border)] text-[var(--color-muted)]'
              }`}
            >
              {STATE_LABELS[state]}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onLabor(entry)}
            className="min-h-[36px] rounded-full border border-[var(--color-border)] px-3 text-sm text-[var(--color-muted)]"
          >
            Labor
          </button>
          <button
            type="button"
            onClick={() => onVoid(entry)}
            className="min-h-[36px] rounded-full border border-[var(--color-border)] px-3 text-sm text-[var(--color-danger)]"
          >
            Anular
          </button>
        </div>
      )}

      {!voided && locked && (
        <p className="mt-2 text-sm">
          <span className={`rounded-full px-2 py-1 text-xs ${STATE_STYLE[entry.state] || ''}`}>
            {STATE_LABELS[entry.state] || entry.state}
          </span>
        </p>
      )}
    </li>
  )
}

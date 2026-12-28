import { Link } from 'react-router-dom'

// Una planilla en la lista. Muestra dónde es y cuánta gente lleva, y en la
// lista de todos, de qué supervisor es.
export default function SheetCard({ sheet, withSupervisor = false }) {
  const counts = sheet.counts || {}
  const total = (counts.present || 0) + (counts.late || 0) + (counts.earlyLeave || 0)
  const where = [sheet.faenaName, sheet.subfaenaName].filter(Boolean).join(' · ')

  return (
    <Link
      to={`/planilla/${sheet.id}`}
      className="block rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{where || sheet.faenaId}</p>
          <p className="truncate text-sm text-[var(--color-muted)]">
            {[sheet.cycleLabel, sheet.laborText, sheet.groupLeader].filter(Boolean).join(' · ') || 'Sin ciclo'}
          </p>
          {withSupervisor && sheet.supervisorName ? (
            <p className="truncate text-sm text-[var(--color-muted)]">
              Supervisor: {sheet.supervisorName}
            </p>
          ) : null}
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-1 text-xs ${
            sheet.status === 'closed'
              ? 'bg-[var(--color-surface-2)] text-[var(--color-muted)]'
              : 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
          }`}
        >
          {sheet.status === 'closed' ? 'Cerrada' : 'Abierta'}
        </span>
      </div>
      <p className="mt-2 text-sm text-[var(--color-muted)]">
        {total === 0 ? 'Sin asistencias todavía' : `${total} ${total === 1 ? 'persona' : 'personas'}`}
      </p>
    </Link>
  )
}

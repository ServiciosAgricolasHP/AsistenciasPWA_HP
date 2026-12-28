import { useState } from 'react'
import SheetCard from './SheetCard.jsx'
import { useDaySheets } from './useDaySheets'
import { ERROR_BOX, FIELD, GHOST_BTN } from '../../components/formStyles'
import { dateLabel, shiftDate } from '../../utils/dates'
import { errorText } from '../../utils/errorText'

// Las planillas de un día, de todos los supervisores: lo que la oficina mira y
// corrige. Empieza en el día de hoy y se mueve de a un día.
export default function AdminSheets({ today }) {
  const [date, setDate] = useState(today)
  const { status, sheets, error } = useDaySheets(date)

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium text-[var(--color-muted)]">Planillas de todos</h2>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Día anterior"
          className={`${GHOST_BTN} mt-1 shrink-0`}
          onClick={() => setDate(shiftDate(date, -1))}
        >
          ◀
        </button>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={`${FIELD} text-center`}
        />
        <button
          type="button"
          aria-label="Día siguiente"
          className={`${GHOST_BTN} mt-1 shrink-0`}
          onClick={() => setDate(shiftDate(date, 1))}
        >
          ▶
        </button>
      </div>

      <p className="text-sm text-[var(--color-muted)]">{dateLabel(date)}</p>

      {status === 'loading' && (
        <p className="text-sm text-[var(--color-muted)]">Buscando las planillas…</p>
      )}

      {status === 'error' && (
        <p className={ERROR_BOX}>{errorText(error, 'No se pudieron buscar las planillas.')}</p>
      )}

      {status === 'ready' && sheets.length === 0 && (
        <p className="text-sm text-[var(--color-muted)]">Ese día no hay planillas.</p>
      )}

      {sheets.map((sheet) => (
        <SheetCard key={sheet.id} sheet={sheet} withSupervisor />
      ))}
    </section>
  )
}

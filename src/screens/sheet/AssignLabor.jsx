import { useState } from 'react'
import { CHIP, FIELD, GHOST_BTN, LABEL, PRIMARY_BTN } from '../../components/formStyles'
import { recentTexts } from '../../services/localPrefs'
import { entryLaborOf, laborOfEntry, laborsOfSheet, sortedEntries } from '../../utils/attendanceSheet'
import { formatRutForDisplay } from '../../utils/rutUtils'

const NONE = []

// Las labores que se ofrecen como botón: las que ya hay en la planilla y las
// últimas que escribió este teléfono, sin repetir.
function laborChips(entries, sheet) {
  const chips = laborsOfSheet(entries, sheet)
  const recent = recentTexts('laborText').filter((t) => !chips.includes(t))
  return [...chips, ...recent]
}

const people = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`

// Asignarle otra labor a parte del grupo: se escribe la labor y se marca a
// quiénes. Sin labor escrita, los marcados vuelven a la del encabezado.
export default function AssignLabor({ sheet, entries = NONE, preselected = NONE, onAssign, onClose }) {
  const [picked, setPicked] = useState(() => [...preselected])
  const [labor, setLabor] = useState(
    () => (preselected.length === 1 ? entries.find((e) => e.workerId === preselected[0])?.laborText : '') || '',
  )

  const visible = sortedEntries(entries).filter((e) => !e.voidedAt)
  const chips = laborChips(entries, sheet)
  const clean = labor.trim()

  const toggle = (workerId) =>
    setPicked((p) => (p.includes(workerId) ? p.filter((x) => x !== workerId) : [...p, workerId]))

  const assign = () => {
    onAssign(picked, entryLaborOf(labor, sheet))
    onClose()
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium">Asignar labor</h2>
        <button type="button" className={GHOST_BTN} onClick={onClose}>
          Volver a la lista
        </button>
      </div>

      <div>
        <label className={LABEL}>
          Labor <span className="text-xs">(como la mandan)</span>
          <input className={FIELD} value={labor} autoFocus onChange={(e) => setLabor(e.target.value)} />
        </label>
        {chips.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {chips.map((t) => (
              <button key={t} type="button" className={CHIP} onClick={() => setLabor(t)}>
                {t}
              </button>
            ))}
          </div>
        )}
        {!clean && (
          <p className="mt-2 text-xs text-[var(--color-muted)]">
            Sin labor escrita, los marcados vuelven a la del encabezado
            {sheet.laborText ? ` (${sheet.laborText})` : ''}.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-[var(--color-muted)]">Marcados: {picked.length}</span>
        <div className="flex gap-2">
          <button type="button" className={CHIP} onClick={() => setPicked(visible.map((e) => e.workerId))}>
            Todos
          </button>
          <button type="button" className={CHIP} onClick={() => setPicked(NONE)}>
            Ninguno
          </button>
        </div>
      </div>

      <ul className="space-y-2">
        {visible.map((e) => (
          <li key={e.workerId}>
            <label className="flex min-h-[44px] items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[var(--color-accent)]"
                checked={picked.includes(e.workerId)}
                onChange={() => toggle(e.workerId)}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{e.name || 'Sin nombre'}</span>
                <span className="block truncate text-xs text-[var(--color-muted)]">
                  {formatRutForDisplay(e.rut)} · {laborOfEntry(e, sheet) || 'Sin labor'}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>

      <button type="button" className={PRIMARY_BTN} disabled={picked.length === 0} onClick={assign}>
        {clean ? `Asignar a ${people(picked.length)}` : `Dejar la del encabezado a ${people(picked.length)}`}
      </button>
    </section>
  )
}

import { useState } from 'react'
import CyclePicker from '../../components/CyclePicker.jsx'
import DayHeaderFields from '../../components/DayHeaderFields.jsx'
import { ERROR_BOX, FIELD, GHOST_BTN, LABEL, PRIMARY_BTN, WARN_BOX } from '../../components/formStyles'
import { editableHeaderOf, headerChangesOf, headerProblem } from '../../utils/attendanceSheet'
import { headerFromPick, laborsOf, placeOfCycle, subfaenaIdOfSheet } from '../../utils/attendanceTree'

const NONE = []

// El encabezado como lo muestran los campos: todo texto. Las horas extra
// vacías son "no hay".
function formOf(sheet, tree) {
  return {
    faenaId: sheet.faenaId || '',
    faenaName: sheet.faenaName || '',
    subfaenaId: subfaenaIdOfSheet(tree, sheet),
    cycleId: sheet.cycleId || '',
    laborId: sheet.laborId || '',
    subfaenaName: sheet.subfaenaName || '',
    cycleLabel: sheet.cycleLabel || '',
    laborName: sheet.laborName || '',
    groupLeader: sheet.groupLeader || '',
    transportName: sheet.transportName || '',
    laborText: sheet.laborText || '',
    startTime: sheet.startTime || '',
    endTime: sheet.endTime || '',
    overtimeHours: sheet.overtimeHours == null ? '' : String(sheet.overtimeHours),
    notes: sheet.notes || '',
  }
}

// Corregir el encabezado de una planilla abierta: el ciclo, la labor del día,
// el grupo, el transporte, los horarios, las horas extra y las observaciones.
// La faena no se cambia: es parte del id de la planilla.
export default function EditHeader({ sheet, tree = NONE, leaders, onSave, onCancel }) {
  const [form, setForm] = useState(() => formOf(sheet, tree))
  const [error, setError] = useState('')
  const [leaving, setLeaving] = useState(false)

  const changes = headerChangesOf(editableHeaderOf(sheet), editableHeaderOf(form))
  const dirty = Object.keys(changes).length > 0
  // El ciclo de la planilla puede no estar entre los ciclos abiertos que tiene
  // este teléfono: ahí el selector no lo muestra, y lo demás se corrige igual.
  const lostCycle = !!form.cycleLabel && !placeOfCycle(tree, form.cycleId)

  const change = (next) => setForm((f) => ({ ...f, ...next }))

  // Elegir en el árbol cambia también los nombres que la planilla lleva
  // copiados, que son los que salen en la imagen.
  const pickCycle = (next) =>
    setForm((f) => {
      const merged = { ...f, ...next }
      const faena = tree.find((x) => x.id === merged.faenaId) || null
      const subfaena = faena?.subfaenas.find((s) => s.id === merged.subfaenaId) || null
      const cycle = subfaena?.cycles.find((c) => c.id === merged.cycleId) || null
      const labor = laborsOf(cycle).find((l) => l.id === merged.laborId) || null
      return { ...merged, ...headerFromPick(subfaena, cycle, labor) }
    })

  const leave = () => (dirty ? setLeaving(true) : onCancel())

  const submit = (e) => {
    e.preventDefault()
    const problem = headerProblem(form)
    if (problem) {
      setError(problem)
      return
    }
    setError('')
    onSave(editableHeaderOf(form), changes)
  }

  if (leaving) {
    return (
      <div className="space-y-4">
        <h2 className="text-base font-medium">Cambios sin guardar</h2>
        <p className="text-sm">Lo que corregiste en el encabezado todavía no se guarda.</p>
        <div className="flex gap-3">
          <button type="button" className={GHOST_BTN} onClick={() => setLeaving(false)}>
            Seguir editando
          </button>
          <button type="button" className={PRIMARY_BTN} onClick={onCancel}>
            Descartar cambios
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium">Corregir el encabezado</h2>
        <button type="button" className={GHOST_BTN} onClick={leave}>
          Volver a la lista
        </button>
      </div>

      <CyclePicker tree={tree} value={form} onChange={pickCycle} lockFaena />

      {lostCycle && (
        <p className={WARN_BOX}>
          El ciclo de esta planilla ({form.cycleLabel}) no está entre los ciclos abiertos de este
          teléfono. Lo demás se corrige igual, y el ciclo queda como está mientras no lo elijas de
          nuevo.
        </p>
      )}

      <DayHeaderFields value={form} onChange={change} leaders={leaders} />

      <label className={LABEL}>
        Horas extra <span className="text-xs">(de todo el grupo)</span>
        <input
          className={FIELD}
          inputMode="decimal"
          value={form.overtimeHours}
          onChange={(e) => change({ overtimeHours: e.target.value })}
        />
      </label>

      <label className={LABEL}>
        Observaciones
        <textarea
          className={`${FIELD} min-h-[88px] py-2`}
          rows={3}
          value={form.notes}
          onChange={(e) => change({ notes: e.target.value })}
        />
      </label>

      {error && <p className={ERROR_BOX}>{error}</p>}

      <div className="flex gap-3">
        <button type="button" className={GHOST_BTN} onClick={leave}>
          Cancelar
        </button>
        <button type="submit" className={PRIMARY_BTN} disabled={!dirty}>
          Guardar
        </button>
      </div>
    </form>
  )
}

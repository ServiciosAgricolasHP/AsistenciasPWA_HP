import { useState } from 'react'
import CyclePicker from '../../components/CyclePicker.jsx'
import DayHeaderFields from '../../components/DayHeaderFields.jsx'
import { ERROR_BOX, PRIMARY_BTN } from '../../components/formStyles'
import { headerProblem, localTime } from '../../utils/attendanceSheet'
import { headerFromPick, laborsOf } from '../../utils/attendanceTree'

const EMPTY = {
  faenaId: '',
  subfaenaId: '',
  cycleId: '',
  laborId: '',
  groupLeader: '',
  transportName: '',
  laborText: '',
  startTime: '',
  endTime: '',
}

// El encabezado de la planilla del día, que es lo que en el papel va arriba de
// las 25 filas: faena, ciclo, grupo, transporte, la labor escrita a mano y los
// horarios.
export default function PrepareDayForm({ tree, leaders, onStart, busy }) {
  const [form, setForm] = useState(() => ({ ...EMPTY, startTime: localTime() }))
  const [error, setError] = useState('')

  const faena = tree.find((f) => f.id === form.faenaId) || null
  const subfaena = faena?.subfaenas.find((s) => s.id === form.subfaenaId) || null
  const cycle = subfaena?.cycles.find((c) => c.id === form.cycleId) || null
  const labor = laborsOf(cycle).find((l) => l.id === form.laborId) || null

  const change = (next) => setForm((f) => ({ ...f, ...next }))

  const submit = (e) => {
    e.preventDefault()
    const problem = headerProblem(form)
    if (problem) {
      setError(problem)
      return
    }
    setError('')
    onStart({
      faenaId: form.faenaId,
      faenaName: faena?.name || '',
      ...headerFromPick(subfaena, cycle, labor),
      groupLeader: form.groupLeader,
      transportName: form.transportName,
      laborText: form.laborText,
      startTime: form.startTime,
      endTime: form.endTime,
    })
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <CyclePicker tree={tree} value={form} onChange={change} />

      <DayHeaderFields value={form} onChange={change} leaders={leaders} />

      {error && <p className={ERROR_BOX}>{error}</p>}

      <button type="submit" disabled={busy} className={PRIMARY_BTN}>
        {busy ? 'Abriendo…' : 'Empezar la planilla'}
      </button>
    </form>
  )
}

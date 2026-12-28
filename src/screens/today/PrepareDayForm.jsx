import { useState } from 'react'
import CyclePicker from '../../components/CyclePicker.jsx'
import { CHIP, ERROR_BOX, FIELD, LABEL, PRIMARY_BTN } from '../../components/formStyles'
import { recentTexts } from '../../services/localPrefs'
import { headerProblem, localTime } from '../../utils/attendanceSheet'
import { headerFromCycle, laborsOf } from '../../utils/attendanceTree'
import { enabledLeaderNames } from '../../utils/groupLeaders'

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

  const leaderNames = enabledLeaderNames(leaders)
  const recentLabors = recentTexts('laborText')
  const recentTransports = recentTexts('transportName')

  const faena = tree.find((f) => f.id === form.faenaId) || null
  const subfaena = faena?.subfaenas.find((s) => s.id === form.subfaenaId) || null
  const cycle = subfaena?.cycles.find((c) => c.id === form.cycleId) || null
  const labor = laborsOf(cycle).find((l) => l.id === form.laborId) || null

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
      ...headerFromCycle(cycle, labor),
      groupLeader: form.groupLeader,
      transportName: form.transportName,
      laborText: form.laborText,
      startTime: form.startTime,
      endTime: form.endTime,
    })
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <CyclePicker
        tree={tree}
        value={form}
        onChange={(next) => setForm((f) => ({ ...f, ...next }))}
      />

      <label className={LABEL}>
        Personal (grupo de)
        <select className={FIELD} value={form.groupLeader} onChange={(e) => setForm((f) => ({ ...f, groupLeader: e.target.value }))}>
          <option value="">Sin grupo</option>
          {leaderNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>

      <div>
        <label className={LABEL}>
          Transporte <span className="text-xs">(quién maneja)</span>
          <input
            className={FIELD}
            value={form.transportName}
            onChange={(e) => setForm((f) => ({ ...f, transportName: e.target.value }))}
          />
        </label>
        {recentTransports.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {recentTransports.map((t) => (
              <button key={t} type="button" className={CHIP} onClick={() => setForm((f) => ({ ...f, transportName: t }))}>
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <label className={LABEL}>
          Labor del día <span className="text-xs">(como la mandan)</span>
          <input
            className={FIELD}
            value={form.laborText}
            onChange={(e) => setForm((f) => ({ ...f, laborText: e.target.value }))}
          />
        </label>
        {recentLabors.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {recentLabors.map((t) => (
              <button key={t} type="button" className={CHIP} onClick={() => setForm((f) => ({ ...f, laborText: t }))}>
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <label className={`${LABEL} flex-1`}>
          Ingreso
          <input
            type="time"
            className={FIELD}
            value={form.startTime}
            onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
          />
        </label>
        <label className={`${LABEL} flex-1`}>
          Salida
          <input
            type="time"
            className={FIELD}
            value={form.endTime}
            onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
          />
        </label>
      </div>

      {error && <p className={ERROR_BOX}>{error}</p>}

      <button type="submit" disabled={busy} className={PRIMARY_BTN}>
        {busy ? 'Abriendo…' : 'Empezar la planilla'}
      </button>
    </form>
  )
}

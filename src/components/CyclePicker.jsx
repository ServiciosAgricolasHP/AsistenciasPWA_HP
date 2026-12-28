import { laborsOf } from '../utils/attendanceTree'
import { FIELD, LABEL } from './formStyles'

// Faena → subfaena → ciclo → labor, desde el árbol de `attendanceCycles`. La
// faena es lo único obligatorio: puede no haber un ciclo abierto y la labor
// del día puede no estar en el ciclo. Con `lockFaena` la faena se muestra y no
// se elige, que es como se corrige una planilla ya abierta: es parte de su id.
export default function CyclePicker({ tree, value, onChange, lockFaena = false }) {
  const faena = tree.find((f) => f.id === value.faenaId) || null
  const subfaena = faena?.subfaenas.find((s) => s.id === value.subfaenaId) || null
  const cycle = subfaena?.cycles.find((c) => c.id === value.cycleId) || null
  const labors = laborsOf(cycle)

  return (
    <div className="space-y-4">
      {lockFaena ? (
        <div className={LABEL}>
          Faena
          <p className="mt-1 text-base text-[var(--color-text)]">
            {faena?.name || value.faenaName || value.faenaId}
          </p>
        </div>
      ) : (
        <label className={LABEL}>
          Faena
          <select
            className={FIELD}
            value={value.faenaId}
            onChange={(e) => onChange({ faenaId: e.target.value, subfaenaId: '', cycleId: '', laborId: '' })}
          >
            <option value="">Elige la faena</option>
            {tree.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name || f.id}
              </option>
            ))}
          </select>
        </label>
      )}

      {faena && faena.subfaenas.length > 0 && (
        <label className={LABEL}>
          Subfaena
          <select
            className={FIELD}
            value={value.subfaenaId}
            onChange={(e) => onChange({ ...value, subfaenaId: e.target.value, cycleId: '', laborId: '' })}
          >
            <option value="">Elige la subfaena</option>
            {faena.subfaenas.map((s) => (
              <option key={s.id || 'sin'} value={s.id}>
                {s.name || 'Sin subfaena'}
              </option>
            ))}
          </select>
        </label>
      )}

      {subfaena && (
        <label className={LABEL}>
          Ciclo
          <select
            className={FIELD}
            value={value.cycleId}
            onChange={(e) => onChange({ ...value, cycleId: e.target.value, laborId: '' })}
          >
            <option value="">Sin ciclo</option>
            {subfaena.cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.cycleLabel || c.id}
              </option>
            ))}
          </select>
        </label>
      )}

      {labors.length > 0 && (
        <label className={LABEL}>
          Labor del ciclo <span className="text-xs">(opcional)</span>
          <select className={FIELD} value={value.laborId} onChange={(e) => onChange({ ...value, laborId: e.target.value })}>
            <option value="">Ninguna</option>
            {labors.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name || l.id}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}

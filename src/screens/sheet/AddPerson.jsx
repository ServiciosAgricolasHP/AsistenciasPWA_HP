import { useState } from 'react'
import { usePreviousRoster } from './usePreviousRoster'
import { ERROR_BOX, FIELD, GHOST_BTN, PRIMARY_BTN, WARN_BOX } from '../../components/formStyles'
import { useAuth } from '../../contexts/AuthContext'
import { shareName } from '../../utils/attendanceSheet'
import { dateLabel } from '../../utils/dates'
import { suggestedWorkers } from '../../utils/previousRoster'
import { formatRutForDisplay, normalizeRut, rutState } from '../../utils/rutUtils'
import { searchWorkers, workerByRut } from '../../utils/workerSearch'

// Una persona en una de las listas: se toca para agregarla a la planilla.
const WorkerOption = ({ worker, inSheet, elsewhere, onPick }) => (
  <li>
    <button
      type="button"
      onClick={() => onPick(worker)}
      className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-left"
    >
      <p className="truncate font-medium">{worker.name || 'Sin nombre'}</p>
      <p className="text-sm text-[var(--color-muted)]">{formatRutForDisplay(worker.rut)}</p>
      {inSheet && <p className="mt-1 text-xs text-[var(--color-muted)]">Ya está en esta planilla</p>}
      {elsewhere && <p className="mt-1 text-xs text-[var(--color-warning)]">Hoy ya está en {elsewhere}</p>}
    </button>
  </li>
)

// Agregar a alguien a mano: se busca por nombre o RUT en la copia de fichas.
// Si no está, se puede pedir el alta y registrar igual su asistencia.
//
// Antes de escribir nada se sugiere a quienes estuvieron la última vez, que es
// lo que ahorra buscar a la misma cuadrilla persona por persona. Se agregan de
// a una: la planilla es la asistencia del día, no una copia de la de ayer.
export default function AddPerson({ sheet, workers, alreadyIn, elsewhere, onAdd, onRequest, onClose }) {
  const { user } = useAuth()
  const [term, setTerm] = useState('')
  const [error, setError] = useState('')

  const previous = usePreviousRoster(sheet?.date, user?.uid, sheet?.faenaId)
  const suggested = suggestedWorkers(workers, previous.workerIds, alreadyIn)
  const hits = searchWorkers(workers, term)
  const clean = normalizeRut(term)
  const state = rutState(clean)
  const unknown = state === 'ok' && !workerByRut(workers, clean)
  // Con algo escrito manda la búsqueda: los sugeridos son el punto de partida.
  const searching = term.length >= 2

  const pick = (worker) => {
    if (alreadyIn.has(worker.id)) {
      setError('Esa persona ya está en esta planilla.')
      return
    }
    setError('')
    onAdd({ workerId: worker.id, rut: worker.rut, name: worker.name, idMethod: 'manual' })
  }

  return (
    <div className="space-y-4">
      <label className="block text-sm text-[var(--color-muted)]">
        Nombre o RUT
        <input
          className={FIELD}
          value={term}
          autoFocus
          autoCapitalize="words"
          onChange={(e) => {
            setTerm(e.target.value)
            setError('')
          }}
        />
      </label>

      {error && <p className={ERROR_BOX}>{error}</p>}

      {!searching && suggested.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-[var(--color-muted)]">
            Estuvieron en {shareName(previous.source)} el {dateLabel(previous.source.date)}. Toca a
            cada persona que esté hoy.
          </p>
          <ul className="space-y-2">
            {suggested.map((w) => (
              <WorkerOption key={w.id} worker={w} elsewhere={elsewhere.get(w.id)} onPick={pick} />
            ))}
          </ul>
        </div>
      )}

      {searching && hits.length > 0 && (
        <ul className="space-y-2">
          {hits.map((w) => (
            <WorkerOption
              key={w.id}
              worker={w}
              inSheet={alreadyIn.has(w.id)}
              elsewhere={elsewhere.get(w.id)}
              onPick={pick}
            />
          ))}
        </ul>
      )}

      {searching && hits.length === 0 && (
        <div className="space-y-3">
          <p className={WARN_BOX}>
            {state === 'badDv'
              ? 'El dígito verificador no calza con el RUT. Revísalo: es el error típico al copiarlo de una hoja.'
              : state === 'ok'
                ? 'No está en las fichas bajadas a este teléfono.'
                : 'No está en las fichas bajadas a este teléfono. Escribe el RUT completo para pedir el alta.'}
          </p>
          {unknown && (
            <button type="button" className={PRIMARY_BTN} onClick={() => onRequest(clean)}>
              Pedir el alta de {formatRutForDisplay(clean)}
            </button>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <button type="button" className={GHOST_BTN} onClick={onClose}>
          Cerrar
        </button>
      </div>

      {!searching && (
        <p className="text-center text-sm text-[var(--color-muted)]">
          Escribe al menos dos letras, o pega el RUT.
        </p>
      )}
    </div>
  )
}

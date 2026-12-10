import { useState } from 'react'
import { ERROR_BOX, FIELD, GHOST_BTN, PRIMARY_BTN, WARN_BOX } from '../../components/formStyles'
import { formatRutForDisplay, normalizeRut, rutState } from '../../utils/rutUtils'
import { searchWorkers, workerByRut } from '../../utils/workerSearch'

// Agregar a alguien a mano: se busca por nombre o RUT en la copia de fichas.
// Si no está, se puede pedir el alta y registrar igual su asistencia.
export default function AddPerson({ workers, alreadyIn, elsewhere, onAdd, onRequest, onClose }) {
  const [term, setTerm] = useState('')
  const [error, setError] = useState('')

  const hits = searchWorkers(workers, term)
  const clean = normalizeRut(term)
  const state = rutState(clean)
  const unknown = state === 'ok' && !workerByRut(workers, clean)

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

      {hits.length > 0 && (
        <ul className="space-y-2">
          {hits.map((w) => {
            const otra = elsewhere.get(w.id)
            return (
              <li key={w.id}>
                <button
                  type="button"
                  onClick={() => pick(w)}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-left"
                >
                  <p className="truncate font-medium">{w.name || 'Sin nombre'}</p>
                  <p className="text-sm text-[var(--color-muted)]">{formatRutForDisplay(w.rut)}</p>
                  {alreadyIn.has(w.id) && <p className="mt-1 text-xs text-[var(--color-muted)]">Ya está en esta planilla</p>}
                  {otra && <p className="mt-1 text-xs text-[var(--color-warning)]">Hoy ya está en {otra}</p>}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {term.length >= 2 && hits.length === 0 && (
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

      {term.length < 2 && (
        <p className="text-center text-sm text-[var(--color-muted)]">
          Escribe al menos dos letras, o pega el RUT.
        </p>
      )}
    </div>
  )
}

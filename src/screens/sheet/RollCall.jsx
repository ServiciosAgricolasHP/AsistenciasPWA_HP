import { useState } from 'react'
import AddPerson from './AddPerson.jsx'
import EntryRow from './EntryRow.jsx'
import ScanPanel from './ScanPanel.jsx'
import { ERROR_BOX, GHOST_BTN, PRIMARY_BTN } from '../../components/formStyles'
import { countsOf, entryOf, STATE_LABELS } from '../../utils/attendanceSheet'
import { buzz } from '../../services/scanner'
import { resolveScan } from '../../utils/scanResolve'

// Las asistencias de la planilla: la lista, los estados y agregar a alguien.
export default function RollCall({ entries, locked, workers, prefixes, elsewhere, onAdd, onState, onVoid, onRequest }) {
  const [adding, setAdding] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [lastScan, setLastScan] = useState(null)
  const [voiding, setVoiding] = useState(null)
  const [reason, setReason] = useState('')

  const counts = countsOf(entries)
  const alreadyIn = new Set(entries.filter((e) => !e.voidedAt).map((e) => e.workerId))
  const visible = [...entries].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es'))

  const add = (person) => {
    onAdd(entryOf(person))
    setAdding(false)
  }

  // Un QR leído: quién es y si entra, lo decide `resolveScan`.
  const scanned = (text) => {
    const result = resolveScan({ text, workers, prefixes, alreadyIn })
    setLastScan({
      ok: result.status === 'added' || result.status === 'already',
      title: result.title,
      rut: result.rut,
      note: result.note,
    })
    if (result.status !== 'added') return
    buzz()
    onAdd(result.entry)
  }

  const confirmVoid = () => {
    const clean = reason.trim()
    if (!clean) return
    onVoid(voiding, clean)
    setVoiding(null)
    setReason('')
  }

  if (scanning) {
    return (
      <ScanPanel
        onCode={scanned}
        last={lastScan}
        onClose={() => {
          setScanning(false)
          setLastScan(null)
        }}
      />
    )
  }

  if (adding) {
    return (
      <AddPerson
        workers={workers}
        alreadyIn={alreadyIn}
        elsewhere={elsewhere}
        onAdd={add}
        onRequest={onRequest}
        onClose={() => setAdding(false)}
      />
    )
  }

  if (voiding) {
    return (
      <div className="space-y-4">
        <p className="text-sm">
          Anular la asistencia de <span className="font-medium">{voiding.name}</span>. No se borra: queda
          con el motivo.
        </p>
        <label className="block text-sm text-[var(--color-muted)]">
          Motivo
          <input
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 text-base outline-none focus:border-[var(--color-accent)]"
            value={reason}
            autoFocus
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <div className="flex gap-3">
          <button type="button" className={GHOST_BTN} onClick={() => setVoiding(null)}>
            Cancelar
          </button>
          <button type="button" className={PRIMARY_BTN} disabled={!reason.trim()} onClick={confirmVoid}>
            Anular
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-wrap gap-2 text-sm">
        {Object.entries(counts).map(([state, n]) =>
          n > 0 ? (
            <span key={state} className="rounded-full bg-[var(--color-surface-2)] px-3 py-1">
              {STATE_LABELS[state]}: <span className="font-medium">{n}</span>
            </span>
          ) : null,
        )}
      </div>

      {entries.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--color-muted)]">
          Todavía no hay asistencias en esta planilla.
        </p>
      ) : (
        <ul className="space-y-3">
          {visible.map((e) => (
            <EntryRow key={e.id} entry={e} locked={locked} onState={onState} onVoid={setVoiding} />
          ))}
        </ul>
      )}

      {locked ? (
        <p className={ERROR_BOX}>La planilla está cerrada. Para corregirla, avísale a la oficina.</p>
      ) : (
        <div className="space-y-3">
          <button type="button" className={PRIMARY_BTN} onClick={() => setScanning(true)}>
            📷 Escanear
          </button>
          <button type="button" className={GHOST_BTN + ' w-full'} onClick={() => setAdding(true)}>
            ＋ Agregar a mano
          </button>
        </div>
      )}
    </div>
  )
}

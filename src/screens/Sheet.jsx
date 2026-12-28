import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import CloseSheet from './sheet/CloseSheet.jsx'
import EditHeader from './sheet/EditHeader.jsx'
import RollCall from './sheet/RollCall.jsx'
import ShareSheet from './sheet/ShareSheet.jsx'
import ScreenLoader from '../components/ScreenLoader.jsx'
import SyncBadge from '../components/SyncBadge.jsx'
import { ERROR_BOX, GHOST_BTN, WARN_BOX } from '../components/formStyles'
import { useAuth } from '../contexts/AuthContext'
import { useDayData } from '../hooks/useDayData'
import { useEntries } from '../hooks/useEntries'
import { useSheet } from '../hooks/useSheet'
import { useTodaySheets } from '../hooks/useTodaySheets'
import {
  addEntry,
  closeSheet,
  setEntriesLabor,
  setEntryState,
  updateHeader,
  voidEntry,
} from '../services/attendanceSheets'
import { rememberText } from '../services/localPrefs'
import { writeLog } from '../services/logger'
import { requestWorker } from '../services/workerRequests'
import { canEditSheet, countsOf, isMySheet, laborsOfSheet } from '../utils/attendanceSheet'
import { openCycles, treeOf } from '../utils/attendanceTree'
import { dateLabel } from '../utils/dates'
import { errorText } from '../utils/errorText'
import { normalizeRut } from '../utils/rutUtils'
import { isAdminRole } from '../utils/userAccounts'

const Row = ({ label, value }) =>
  value ? (
    <div className="flex justify-between gap-3 py-1">
      <span className="text-sm text-[var(--color-muted)]">{label}</span>
      <span className="text-right text-sm">{value}</span>
    </div>
  ) : null

// Dónde más está hoy cada persona, entre las planillas de esta cuenta. Las de
// otros supervisores no entran: la pantalla consulta solo las propias.
function elsewhereOf(sheets, currentId) {
  const map = new Map()
  for (const s of sheets) {
    if (s.id === currentId) continue
    for (const workerId of s.workerIds || []) {
      if (!map.has(workerId)) map.set(workerId, s.faenaName || s.faenaId)
    }
  }
  return map
}

// Una planilla: el encabezado y quiénes están.
export default function Sheet() {
  const { id } = useParams()
  const { user, displayName } = useAuth()
  const [closing, setClosing] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [editing, setEditing] = useState(false)
  const { status, sheet, pending, error } = useSheet(id)
  const { entries, pending: entriesPending } = useEntries(id)
  const day = useDayData()
  const today = useTodaySheets(sheet?.date, user?.uid)

  const mine = isMySheet(id, user?.uid)
  // Un admin ve y corrige cualquier planilla, abierta o cerrada: las reglas ya
  // se lo permiten y cada cambio queda en la auditoría a su nombre. Un
  // supervisor, solo la suya y mientras está abierta.
  const admin = isAdminRole(user?.role)
  const locked = !canEditSheet({ id, uid: user?.uid, role: user?.role, status: sheet?.status })
  const inPanel = editing || closing || sharing
  // Las labores que hay en la planilla: con más de una, la tarjeta las muestra
  // todas, porque la del encabezado ya no es la de todo el grupo.
  const labors = laborsOfSheet(entries, sheet)
  const tree = treeOf(openCycles(day.cycles))

  const add = (entry) => addEntry(id, entry, [...entries, entry], user.uid)

  // La labor de parte del grupo. Vacía los deja con la del encabezado, que es
  // la de todos los que no tienen otra.
  const assignLabor = (workerIds, laborText) => {
    setEntriesLabor(id, workerIds, laborText, entries, user.uid)
    rememberText('laborText', laborText)
  }

  const changeState = (entry, state) =>
    setEntryState(id, entry.workerId, state, entries.map((e) => (e.id === entry.id ? { ...e, state } : e)), user.uid)

  const audit = (action, extra) =>
    writeLog({
      action,
      entity: 'attendanceSheet',
      entityId: id,
      uid: user.uid,
      email: user.email,
      userName: displayName,
      ...extra,
    })

  // Anular deja registro en la auditoría: es el único cambio que le saca a
  // alguien una asistencia ya tomada.
  const annul = (entry, reason) => {
    voidEntry(id, entry.workerId, reason, entries.map((e) => (e.id === entry.id ? { ...e, voidedAt: true } : e)), user.uid)
    audit('update', {
      changes: { 'entries.voided': { from: '', to: entry.workerId } },
      meta: { workerId: entry.workerId, workerRut: entry.rut, voidReason: reason },
    })
  }

  // Corregir el encabezado de una planilla abierta. Lo que quedó mal al
  // prepararla se arregla acá, y el cambio queda en la auditoría.
  const saveHeader = (header, changes) => {
    updateHeader(id, header, user.uid)
    rememberText('laborText', header.laborText)
    rememberText('transportName', header.transportName)
    audit('update', { changes })
    setEditing(false)
  }

  const close = () => {
    closeSheet(id, entries, user.uid)
    audit('update', { changes: { status: { from: 'open', to: 'closed' } }, meta: { counts: countsOf(entries) } })
    setClosing(false)
  }

  // Alguien sin ficha: se pide el alta y su asistencia queda apuntando a la
  // solicitud. El id es su RUT normalizado, que es con lo que la oficina crea
  // la ficha.
  const requestAndAdd = (rut) => {
    const workerRequestId = requestWorker({
      rut,
      idMethod: 'manual',
      sheetId: id,
      uid: user.uid,
      requestedByName: displayName,
    })
    const entry = {
      workerId: normalizeRut(rut),
      rut: normalizeRut(rut),
      name: '',
      idType: 'rut',
      idMethod: 'manual',
      state: 'present',
      workerRequestId,
    }
    add(entry)
  }

  return (
    <main className="flex h-full flex-col gap-4 p-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold">{sheet?.faenaName || 'Planilla'}</h1>
          <p className="text-sm text-[var(--color-muted)]">{dateLabel(sheet?.date)}</p>
        </div>
        <Link to="/hoy" className={`${GHOST_BTN} shrink-0 leading-[44px]`}>
          Volver
        </Link>
      </header>

      <SyncBadge />

      {(pending || entriesPending) && (
        <p className="rounded-lg bg-[var(--color-warning-soft)] px-3 py-2 text-sm text-[var(--color-warning)]">
          Esta planilla tiene cambios sin confirmar del servidor: quedan guardados en el teléfono y
          suben solos cuando vuelva la señal.
        </p>
      )}

      {status === 'loading' && <ScreenLoader label="Abriendo la planilla…" />}

      {status === 'error' && <p className={ERROR_BOX}>{errorText(error, 'No se pudo abrir la planilla.')}</p>}

      {status === 'missing' && (
        <p className={ERROR_BOX}>Esta planilla no existe, o todavía no llegó a este teléfono.</p>
      )}

      {status === 'ready' && (
        <>
          {!mine && !admin && (
            <p className={ERROR_BOX}>Esta planilla es de otra cuenta: puedes verla, pero no escribir en ella.</p>
          )}

          {!mine && admin && (
            <p className={WARN_BOX}>
              Planilla de {sheet.supervisorName || 'otro supervisor'}. La corriges como
              administrador: cada cambio queda en la auditoría a tu nombre.
            </p>
          )}

          {admin && sheet.status === 'closed' && (
            <p className={WARN_BOX}>Esta planilla está cerrada. Se corrige tal como está, sin reabrirla.</p>
          )}

          {!inPanel && (
            <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <Row label="Subfaena" value={sheet.subfaenaName} />
              <Row label="Ciclo" value={sheet.cycleLabel} />
              <Row label="Labor del ciclo" value={sheet.laborName} />
              <Row label="Labor del día" value={labors.length > 1 ? labors.join(' · ') : sheet.laborText} />
              <Row label="Personal (grupo de)" value={sheet.groupLeader} />
              <Row label="Transporte" value={sheet.transportName} />
              <Row label="Ingreso" value={sheet.startTime} />
              <Row label="Salida" value={sheet.endTime} />
              <Row label="Horas extra" value={sheet.overtimeHours} />
              <Row label="Observaciones" value={sheet.notes} />
              <Row label="Supervisor" value={sheet.supervisorName} />
              <Row label="Estado" value={sheet.status === 'closed' ? 'Cerrada' : 'Abierta'} />
              {!locked && (
                <button
                  type="button"
                  className={`${GHOST_BTN} mt-3 w-full`}
                  onClick={() => setEditing(true)}
                >
                  Corregir el encabezado
                </button>
              )}
            </section>
          )}

          {editing ? (
            <EditHeader
              sheet={sheet}
              tree={tree}
              leaders={day.leaders}
              onSave={saveHeader}
              onCancel={() => setEditing(false)}
            />
          ) : closing ? (
            <CloseSheet entries={entries} onClose={close} onCancel={() => setClosing(false)} />
          ) : sharing ? (
            <ShareSheet
              sheet={sheet}
              entries={entries}
              companies={day.companies}
              onClose={() => setSharing(false)}
            />
          ) : (
            <>
              <RollCall
                sheet={sheet}
                entries={entries}
                locked={locked}
                workers={day.workers}
                prefixes={day.prefixes}
                elsewhere={elsewhereOf(today.sheets, id)}
                onAdd={add}
                onState={changeState}
                onVoid={annul}
                onRequest={requestAndAdd}
                onLabor={assignLabor}
              />
              {entries.length > 0 && (
                <button type="button" className={GHOST_BTN} onClick={() => setSharing(true)}>
                  Compartir la planilla
                </button>
              )}
              {!locked && sheet.status === 'open' && entries.length > 0 && (
                <button type="button" className={GHOST_BTN} onClick={() => setClosing(true)}>
                  Cerrar la planilla
                </button>
              )}
            </>
          )}
        </>
      )}
    </main>
  )
}

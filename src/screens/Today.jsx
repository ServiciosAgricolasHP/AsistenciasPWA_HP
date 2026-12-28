import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AdminSheets from './today/AdminSheets.jsx'
import PrepareDayForm from './today/PrepareDayForm.jsx'
import SheetCard from './today/SheetCard.jsx'
import ScreenLoader from '../components/ScreenLoader.jsx'
import SyncBadge from '../components/SyncBadge.jsx'
import { ERROR_BOX, GHOST_BTN, WARN_BOX } from '../components/formStyles'
import { useAuth } from '../contexts/AuthContext'
import { useDayData } from '../hooks/useDayData'
import { useTodaySheets } from '../hooks/useTodaySheets'
import { openSheet } from '../services/attendanceSheets'
import { rememberText } from '../services/localPrefs'
import { writeLog } from '../services/logger'
import { attempt } from '../utils/attempt'
import { APP_VERSION } from '../utils/appVersion'
import { sheetHeaderOf, todayOf } from '../utils/attendanceSheet'
import { openCycles, treeOf } from '../utils/attendanceTree'
import { dateLabel } from '../utils/dates'
import { errorText } from '../utils/errorText'
import { isAdminRole } from '../utils/userAccounts'

// El día: las planillas que ya hay y el formulario para abrir una nueva.
export default function Today() {
  const { user, displayName, logout } = useAuth()
  const date = todayOf()
  const day = useDayData()
  const sheets = useTodaySheets(date, user?.uid)
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const tree = treeOf(openCycles(day.cycles))

  const start = async (header) => {
    setBusy(true)
    setError('')
    const { value, error: err } = await attempt(() =>
      openSheet({
        date,
        faenaId: header.faenaId,
        uid: user.uid,
        supervisorName: displayName,
        header: sheetHeaderOf(header),
      }),
    )
    setBusy(false)
    if (err) {
      setError(errorText(err, 'No se pudo abrir la planilla.'))
      return
    }
    const { sheet, created } = value
    rememberText('laborText', header.laborText)
    rememberText('transportName', header.transportName)
    // Abrir una planilla queda en la auditoría; cada asistencia no, que son
    // decenas por día y su registro es la asistencia misma.
    if (created) {
      writeLog({
        action: 'create',
        entity: 'attendanceSheet',
        entityId: sheet.id,
        uid: user.uid,
        email: user.email,
        userName: displayName,
        after: { date, faenaId: sheet.faenaId, faenaName: sheet.faenaName, cycleId: sheet.cycleId },
      })
    }
    sheets.remember(sheet)
    navigate(`/planilla/${sheet.id}`)
  }

  return (
    <main className="flex h-full flex-col gap-5 p-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold">{dateLabel(date)}</h1>
          <p className="truncate text-sm text-[var(--color-muted)]">{displayName}</p>
        </div>
        <button type="button" onClick={logout} className={`${GHOST_BTN} shrink-0`}>
          Salir
        </button>
      </header>

      <SyncBadge />

      {day.status === 'loading' && <ScreenLoader label="Bajando faenas y trabajadores…" />}

      {day.status === 'error' && (
        <div className="space-y-3">
          <p className={ERROR_BOX}>{errorText(day.error, 'No se pudieron bajar las listas.')}</p>
          <button type="button" onClick={day.reload} className={GHOST_BTN}>
            Volver a intentar
          </button>
        </div>
      )}

      {day.status === 'ready' && (
        <>
          {tree.length === 0 && (
            <p className={WARN_BOX}>
              No hay faenas con un ciclo abierto en este teléfono. Conéctate a internet y vuelve a
              bajar las listas antes de salir a terreno.
            </p>
          )}

          {sheets.sheets.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-medium text-[var(--color-muted)]">Planillas de hoy</h2>
              {sheets.sheets.map((s) => (
                <SheetCard key={s.id} sheet={s} />
              ))}
            </section>
          )}

          {/* La oficina ve las planillas de cualquier supervisor y las corrige. */}
          {isAdminRole(user?.role) && <AdminSheets today={date} />}

          <section className="space-y-3">
            <h2 className="text-sm font-medium text-[var(--color-muted)]">Preparar el día</h2>
            {error && <p className={ERROR_BOX}>{error}</p>}
            <PrepareDayForm tree={tree} leaders={day.leaders} onStart={start} busy={busy} />
          </section>

          <footer className="space-y-2 pt-2 text-center text-xs text-[var(--color-muted)]">
            <button type="button" onClick={day.reload} className="underline">
              Volver a bajar las listas
            </button>
            {/* Para cuando la cámara de un teléfono no enfoca el carnet. */}
            <p>
              <Link to="/camara" className="underline">
                Revisar la cámara
              </Link>
            </p>
            {/* La versión, para saber de una mirada si el teléfono ya tiene la última. */}
            <p>{APP_VERSION}</p>
          </footer>
        </>
      )}
    </main>
  )
}

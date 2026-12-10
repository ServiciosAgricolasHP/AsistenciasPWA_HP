import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ScreenLoader from '../components/ScreenLoader.jsx'
import { ERROR_BOX, GHOST_BTN } from '../components/formStyles'
import { useAuth } from '../contexts/AuthContext'
import { getSheet } from '../services/attendanceSheets'
import { attempt } from '../utils/attempt'
import { isMySheet } from '../utils/attendanceSheet'
import { dateLabel } from '../utils/dates'
import { errorText } from '../utils/errorText'

async function load(setState, id) {
  const { value, error } = await attempt(() => getSheet(id))
  if (error) {
    setState({ status: 'error', sheet: null, error })
    return
  }
  setState(value ? { status: 'ready', sheet: value, error: null } : { status: 'missing', sheet: null, error: null })
}

const Row = ({ label, value }) =>
  value ? (
    <div className="flex justify-between gap-3 py-1">
      <span className="text-sm text-[var(--color-muted)]">{label}</span>
      <span className="text-right text-sm">{value}</span>
    </div>
  ) : null

// Una planilla: el encabezado y quiénes están. Pasar lista entra acá.
export default function Sheet() {
  const { id } = useParams()
  const { user } = useAuth()
  const [state, setState] = useState({ status: 'loading', sheet: null, error: null })

  useEffect(() => {
    load(setState, id)
  }, [id])

  const mine = isMySheet(id, user?.uid)
  const sheet = state.sheet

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

      {state.status === 'loading' && <ScreenLoader label="Abriendo la planilla…" />}

      {state.status === 'error' && <p className={ERROR_BOX}>{errorText(state.error, 'No se pudo abrir la planilla.')}</p>}

      {state.status === 'missing' && (
        <p className={ERROR_BOX}>Esta planilla no existe, o todavía no llegó a este teléfono.</p>
      )}

      {state.status === 'ready' && (
        <>
          {!mine && (
            <p className={ERROR_BOX}>
              Esta planilla es de otra cuenta: puedes verla, pero no escribir en ella.
            </p>
          )}

          <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <Row label="Subfaena" value={sheet.subfaenaName} />
            <Row label="Ciclo" value={sheet.cycleLabel} />
            <Row label="Labor del ciclo" value={sheet.laborName} />
            <Row label="Labor del día" value={sheet.laborText} />
            <Row label="Personal (grupo de)" value={sheet.groupLeader} />
            <Row label="Transporte" value={sheet.transportName} />
            <Row label="Ingreso" value={sheet.startTime} />
            <Row label="Salida" value={sheet.endTime} />
            <Row label="Supervisor" value={sheet.supervisorName} />
            <Row label="Estado" value={sheet.status === 'closed' ? 'Cerrada' : 'Abierta'} />
          </section>

          <section className="flex flex-1 items-center justify-center text-center">
            <p className="text-sm text-[var(--color-muted)]">Todavía no hay asistencias en esta planilla.</p>
          </section>
        </>
      )}
    </main>
  )
}

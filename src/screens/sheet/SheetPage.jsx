import { clockOf, ID_METHOD_LABELS, laborOfEntry, STATE_LABELS, uploadGapText } from '../../utils/attendanceSheet'
import { dateLabel } from '../../utils/dates'
import { LEGAL_NOTICE } from '../../utils/legal'
import { formatRutForDisplay } from '../../utils/rutUtils'
import { shortId } from '../../utils/sheetImage'

// Una página de la imagen. Es el ancho fijo de la hoja, no el del teléfono:
// la imagen se ve igual venga de donde venga.
const PAGE_WIDTH = 760

const Field = ({ label, value }) =>
  value ? (
    <p className="leading-6">
      <span className="text-[var(--color-muted)]">{label}: </span>
      <span className="font-medium">{value}</span>
    </p>
  ) : null

// La constancia de cómo se identificó a la persona y a qué hora quedó
// registrada, que es lo que en el papel ocupaba la columna FIRMA.
function proofOf(entry) {
  const parts = [ID_METHOD_LABELS[entry.idMethod] || 'A mano']
  const time = clockOf(entry.deviceAt)
  if (time) parts.push(time)
  if (entry.state && entry.state !== 'present') parts.push(STATE_LABELS[entry.state] || entry.state)
  return parts.join(' · ')
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

const NONE = []

// Cuánta gente quedó en cada labor, para el pie de la última página.
const laborTotals = (laborCounts) => laborCounts.map(({ labor, count }) => `${labor}: ${count}`).join(' · ')

// Los totales del pie: las personas por estado, sin las anuladas.
function totalsText(counts) {
  const parts = [plural(counts.present, 'presente', 'presentes')]
  if (counts.late) parts.push(plural(counts.late, 'atrasado', 'atrasados'))
  if (counts.earlyLeave) parts.push(counts.earlyLeave === 1 ? '1 se retiró' : `${counts.earlyLeave} se retiraron`)
  if (counts.absent) parts.push(plural(counts.absent, 'ausente', 'ausentes'))
  return parts.join(' · ')
}

// La planilla del día como se comparte: los campos del papel en el mismo
// orden, las personas con su constancia y el pie con la empresa. Con más de
// una labor, cada persona lleva la suya en una columna.
export default function SheetPage({ sheet, page, counts, laborCounts = NONE, company, stamp }) {
  const showLabor = laborCounts.length > 1
  // Los totales van en la última página: en la primera, con 25 filas a la
  // vista, el total de toda la planilla no calza con lo que se lee.
  const last = page.page === page.of
  const faena = [sheet.faenaName, sheet.subfaenaName].filter(Boolean).join(' · ')
  const cycle = [sheet.cycleLabel, sheet.laborName].filter(Boolean).join(' · ')

  return (
    <div
      style={{ width: PAGE_WIDTH }}
      className="bg-[var(--color-surface)] p-6 text-[13px] text-[var(--color-text)]"
    >
      <header className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] pb-3">
        <div>
          <h2 className="text-lg font-bold tracking-wide">PLANILLA DE ASISTENCIA</h2>
          <p className="text-[var(--color-muted)]">{company?.razonSocial || company?.alias || ''}</p>
        </div>
        <img src={`${import.meta.env.BASE_URL}icon.png`} alt="" className="h-12 w-12 rounded-lg" />
      </header>

      <section className="mt-3 grid grid-cols-2 gap-x-6">
        <Field label="TRANSPORTE" value={sheet.transportName} />
        <Field label="FECHA" value={dateLabel(sheet.date)} />
        <Field label="PERSONAL (grupo de)" value={sheet.groupLeader} />
        <Field label="OTROS" value={sheet.laborText} />
        <Field label="HORARIO INGRESO" value={sheet.startTime} />
        <Field label="HORARIO DE SALIDA" value={sheet.endTime} />
      </section>

      {(faena || cycle) && (
        <p className="mt-2 border-t border-[var(--color-border)] pt-2 text-[12px] text-[var(--color-muted)]">
          {[faena, cycle].filter(Boolean).join(' — ')}
        </p>
      )}

      <table className="mt-3 w-full border-collapse">
        <thead>
          <tr className="bg-[var(--color-surface-2)] text-left">
            <th className="w-10 border border-[var(--color-border)] px-2 py-1">N°</th>
            <th className="border border-[var(--color-border)] px-2 py-1">NOMBRE</th>
            <th className="w-32 border border-[var(--color-border)] px-2 py-1">RUT</th>
            {showLabor && <th className="w-36 border border-[var(--color-border)] px-2 py-1">LABOR</th>}
            <th className="w-48 border border-[var(--color-border)] px-2 py-1">CONSTANCIA</th>
          </tr>
        </thead>
        <tbody>
          {page.rows.map(({ n, entry }) => (
            <tr key={entry.id || entry.workerId} className={entry.voidedAt ? 'text-[var(--color-muted)]' : ''}>
              <td className="border border-[var(--color-border)] px-2 py-1 text-right">{n}</td>
              <td className={`border border-[var(--color-border)] px-2 py-1 ${entry.voidedAt ? 'line-through' : ''}`}>
                {entry.name || 'Sin nombre'}
              </td>
              <td className="whitespace-nowrap border border-[var(--color-border)] px-2 py-1">
                {formatRutForDisplay(entry.rut)}
              </td>
              {showLabor && (
                <td className="border border-[var(--color-border)] px-2 py-1">
                  {laborOfEntry(entry, sheet)}
                </td>
              )}
              <td className="whitespace-nowrap border border-[var(--color-border)] px-2 py-1">
                {entry.voidedAt ? `Anulada: ${entry.voidReason || ''}` : proofOf(entry)}
                {!entry.voidedAt && uploadGapText(entry) && (
                  <span className="block text-[11px] text-[var(--color-muted)]">{uploadGapText(entry)}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="mt-3 border-t border-[var(--color-border)] pt-2">
        {last && <p className="font-medium">{totalsText(counts)}</p>}
        {last && showLabor ? <p>Por labor: {laborTotals(laborCounts)}</p> : null}
        {last && sheet.overtimeHours ? <p>Horas extra: {sheet.overtimeHours}</p> : null}
        {last && sheet.notes ? (
          <p className="mt-1">
            <span className="text-[var(--color-muted)]">Observaciones: </span>
            {sheet.notes}
          </p>
        ) : null}
        <p className="mt-2 text-[12px]">
          {company ? `${company.razonSocial || company.alias} · RUT ${formatRutForDisplay(company.rut)}` : ''}
        </p>
        <p className="text-[11px] text-[var(--color-muted)]">
          Supervisor: {sheet.supervisorName || ''} · Planilla {shortId(sheet.id)} · Generada {stamp}
          {page.of > 1 ? ` · Página ${page.page} de ${page.of}` : ''}
        </p>
        <p className="mt-1 text-[11px] text-[var(--color-muted)]">{LEGAL_NOTICE}</p>
      </footer>
    </div>
  )
}

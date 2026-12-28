import { useRef, useState } from 'react'
import SheetPage from './SheetPage.jsx'
import { useShareImage } from './useShareImage'
import ScreenLoader from '../../components/ScreenLoader.jsx'
import { ERROR_BOX, GHOST_BTN, LABEL, FIELD, PRIMARY_BTN } from '../../components/formStyles'
import { rememberCompany, savedCompanyId } from '../../services/localPrefs'
import { countsByLabor, countsOf, sortedEntries } from '../../utils/attendanceSheet'
import { companyForSheet, enabledCompanies } from '../../utils/companies'
import { dateLabel } from '../../utils/dates'
import { errorText } from '../../utils/errorText'
import { LEGAL_NOTICE } from '../../utils/legal'
import { fileNameOf, pagesOf, stampLabel } from '../../utils/sheetImage'

const NONE = []

// Compartir la planilla como imagen: la misma hoja que se llenaba en papel.
// Las páginas se dibujan fuera de pantalla y lo que se ve es el PNG ya
// generado, así la vista previa es exactamente lo que se manda.
export default function ShareSheet({ sheet, entries = NONE, companies = NONE, onClose }) {
  const containerRef = useRef(null)
  const [companyId, setCompanyId] = useState(savedCompanyId)
  const [sent, setSent] = useState(null)
  // La hora en que se armó la imagen, la misma en todas sus páginas.
  const [stamp] = useState(stampLabel)

  const rows = sortedEntries(entries)
  const pages = pagesOf(rows)
  const counts = countsOf(entries)
  const laborCounts = countsByLabor(entries, sheet)
  const options = enabledCompanies(companies)
  const company = companyForSheet(companies, companyId)

  const nameOf = (i) =>
    fileNameOf({
      date: sheet.date,
      faenaName: sheet.faenaName,
      faenaId: sheet.faenaId,
      page: i + 1,
      of: pages.length,
    })

  const image = useShareImage({
    containerRef,
    revision: `${sheet.id}|${rows.length}|${laborCounts.map((l) => `${l.labor}:${l.count}`).join('|')}|${company?.id || ''}|${stamp}`,
    nameOf,
  })

  const pickCompany = (id) => {
    setCompanyId(id)
    rememberCompany(id)
  }

  const send = async () => {
    setSent(null)
    const result = await image.share(`Planilla de asistencia · ${sheet.faenaName || ''} · ${dateLabel(sheet.date)}`)
    if (!result.ok && result.error) setSent({ ok: false, text: errorText(result.error, 'No se pudo compartir la imagen.') })
    else if (result.downloaded) setSent({ ok: true, text: 'Se descargó la imagen.' })
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium">Compartir la planilla</h2>
        <button type="button" className={GHOST_BTN} onClick={onClose}>
          Volver a la lista
        </button>
      </div>

      {options.length > 1 && (
        <label className="block">
          <span className={LABEL}>Empresa</span>
          <select className={FIELD} value={company?.id || ''} onChange={(e) => pickCompany(e.target.value)}>
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.alias || c.razonSocial}
              </option>
            ))}
          </select>
        </label>
      )}

      {image.status === 'working' && <ScreenLoader label="Armando la imagen…" />}

      {image.status === 'error' && (
        <p className={ERROR_BOX}>{errorText(image.error, 'No se pudo armar la imagen.')}</p>
      )}

      {image.status === 'ready' && (
        <>
          {image.images.map((img) => (
            <img
              key={img.name}
              src={img.url}
              alt=""
              className="w-full rounded-lg border border-[var(--color-border)]"
            />
          ))}
          <button type="button" className={PRIMARY_BTN} onClick={send}>
            Compartir {pages.length > 1 ? `las ${pages.length} páginas` : 'la imagen'}
          </button>
          <button type="button" className={GHOST_BTN} onClick={image.download}>
            Descargar
          </button>
        </>
      )}

      {sent && (
        <p className={sent.ok ? 'text-sm text-[var(--color-muted)]' : ERROR_BOX}>{sent.text}</p>
      )}

      <p className="text-xs text-[var(--color-muted)]">{LEGAL_NOTICE}</p>

      {/* Las páginas que se capturan: fuera de pantalla, con el ancho de la
          hoja y no el del teléfono. */}
      <div ref={containerRef} aria-hidden className="fixed left-[-99999px] top-0" data-export-hide>
        {pages.map((page) => (
          <div key={page.page} data-sheet-page>
            <SheetPage
              sheet={sheet}
              page={page}
              counts={counts}
              laborCounts={laborCounts}
              company={company}
              stamp={stamp}
            />
          </div>
        ))}
      </div>
    </section>
  )
}

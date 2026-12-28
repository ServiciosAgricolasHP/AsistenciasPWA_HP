import { CHIP, FIELD, LABEL } from './formStyles'
import { recentTexts } from '../services/localPrefs'
import { enabledLeaderNames } from '../utils/groupLeaders'

const NONE = []

// Los campos del día que el supervisor escribe a mano: de qué grupo es la
// gente, quién maneja, la labor del día y los horarios. Los chips son los
// últimos textos de este teléfono, para no volver a tipearlos.
export default function DayHeaderFields({ value, onChange, leaders = NONE }) {
  const leaderNames = enabledLeaderNames(leaders)
  const recentLabors = recentTexts('laborText')
  const recentTransports = recentTexts('transportName')

  return (
    <div className="space-y-5">
      <label className={LABEL}>
        Personal (grupo de)
        <select className={FIELD} value={value.groupLeader} onChange={(e) => onChange({ groupLeader: e.target.value })}>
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
            value={value.transportName}
            onChange={(e) => onChange({ transportName: e.target.value })}
          />
        </label>
        {recentTransports.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {recentTransports.map((t) => (
              <button key={t} type="button" className={CHIP} onClick={() => onChange({ transportName: t })}>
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
            value={value.laborText}
            onChange={(e) => onChange({ laborText: e.target.value })}
          />
        </label>
        {recentLabors.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {recentLabors.map((t) => (
              <button key={t} type="button" className={CHIP} onClick={() => onChange({ laborText: t })}>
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
            value={value.startTime}
            onChange={(e) => onChange({ startTime: e.target.value })}
          />
        </label>
        <label className={`${LABEL} flex-1`}>
          Salida
          <input
            type="time"
            className={FIELD}
            value={value.endTime}
            onChange={(e) => onChange({ endTime: e.target.value })}
          />
        </label>
      </div>
    </div>
  )
}

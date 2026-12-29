import { useEffect, useState } from 'react'
import { listMySheetsOfDay } from '../../services/attendanceSheets'
import { attempt } from '../../utils/attempt'
import { shiftDate } from '../../utils/dates'
import { ROSTER_DAYS_BACK, rosterSourceOf } from '../../utils/previousRoster'

const NONE = []
const START = { source: null, workerIds: NONE }

// Quiénes estuvieron la última vez, de las planillas de esta misma cuenta: se
// mira día por día hacia atrás y se corta en el primero que tiene planilla.
//
// Cuesta una consulta por día mirado y nada más: el documento de la planilla
// ya trae `workerIds`, así que las asistencias de esos días no se leen, y los
// nombres salen de la copia de fichas que está en el teléfono. Sin señal no
// hay sugeridos y el día sigue igual.
async function load(setState, token, date, uid, faenaId) {
  for (let back = 1; back <= ROSTER_DAYS_BACK; back += 1) {
    const { value, error } = await attempt(() => listMySheetsOfDay(shiftDate(date, -back), uid))
    if (error || token.cancelled) return
    const source = rosterSourceOf(value, faenaId)
    if (source) {
      setState({ source, workerIds: source.workerIds })
      return
    }
  }
}

export function usePreviousRoster(date, uid, faenaId) {
  const [state, setState] = useState(START)

  useEffect(() => {
    if (!date || !uid) return undefined
    const token = { cancelled: false }
    load(setState, token, date, uid, faenaId)
    return () => {
      token.cancelled = true
    }
  }, [date, uid, faenaId])

  return state
}

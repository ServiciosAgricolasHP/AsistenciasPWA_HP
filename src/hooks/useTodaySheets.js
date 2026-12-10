import { useEffect, useState } from 'react'
import { listMySheetsOfDay } from '../services/attendanceSheets'
import { attempt } from '../utils/attempt'

// Las planillas de hoy de quien tiene la sesión. Son pocas por día: una por
// faena. Sin señal salen de la caché de Firestore, si ya se consultaron.
async function load(setState, date, uid) {
  setState((s) => ({ ...s, status: 'loading' }))
  const { value, error } = await attempt(() => listMySheetsOfDay(date, uid))
  setState(error ? { status: 'error', sheets: [], error } : { status: 'ready', sheets: value, error: null })
}

export function useTodaySheets(date, uid) {
  const [state, setState] = useState({ status: 'loading', sheets: [], error: null })

  useEffect(() => {
    if (date && uid) load(setState, date, uid)
  }, [date, uid])

  return {
    ...state,
    // Una planilla recién abierta entra a la lista sin volver a consultar.
    remember: (sheet) =>
      setState((s) => ({ ...s, sheets: [sheet, ...s.sheets.filter((x) => x.id !== sheet.id)] })),
  }
}

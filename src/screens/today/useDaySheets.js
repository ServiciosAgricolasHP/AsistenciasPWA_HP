import { useEffect, useState } from 'react'
import { listSheetsOfDay } from '../../services/attendanceSheets'
import { sheetsInOrder } from '../../utils/attendanceSheet'
import { attempt } from '../../utils/attempt'

// Las planillas de un día, de todos los supervisores. La consulta sin el
// filtro por supervisor solo se la autorizan las reglas a una cuenta de
// oficina. Sin señal salen de la caché de Firestore, si ya se consultaron.
async function load(setState, date) {
  setState((s) => ({ ...s, status: 'loading' }))
  const { value, error } = await attempt(() => listSheetsOfDay(date))
  setState(
    error
      ? { status: 'error', sheets: [], error }
      : { status: 'ready', sheets: sheetsInOrder(value), error: null },
  )
}

export function useDaySheets(date) {
  const [state, setState] = useState({ status: 'loading', sheets: [], error: null })

  useEffect(() => {
    if (date) load(setState, date)
  }, [date])

  return state
}

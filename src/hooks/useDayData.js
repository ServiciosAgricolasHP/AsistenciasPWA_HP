import { useEffect, useState } from 'react'
import { ALL_LISTS, companiesList } from '../services/lists'
import { attempt } from '../utils/attempt'

const INITIAL = {
  status: 'loading',
  cycles: [],
  workers: [],
  prefixes: [],
  leaders: [],
  companies: [],
  reads: 0,
  error: null,
}

// La empresa del pie de la imagen se baja junto con lo demás, así la planilla
// se puede compartir sin señal. Es lo único que esta lista aporta: si la
// cuenta no puede leerla, la imagen sale sin el pie y el día sigue.
const syncCompanies = (fresh) => companiesList.sync({ fresh }).catch(() => ({ data: [], reads: 0 }))

// Baja las copias que el supervisor necesita en terreno. Sin señal
// salen de la caché de Firestore, y lo que nunca se bajó queda vacío: por eso
// el paso de preparar el día existe y se hace con red.
async function loadLists(setState, fresh) {
  setState((s) => ({ ...s, status: 'loading', error: null }))
  const { value, error } = await attempt(() =>
    Promise.all([...ALL_LISTS.map((l) => l.sync({ fresh })), syncCompanies(fresh)]),
  )
  if (error) {
    setState((s) => ({ ...s, status: 'error', error }))
    return
  }
  const [cycles, workers, prefixes, leaders, companies] = value
  setState({
    status: 'ready',
    cycles: cycles.data,
    workers: workers.data,
    prefixes: prefixes.data,
    leaders: leaders.data,
    companies: companies.data,
    reads: value.reduce((n, r) => n + r.reads, 0),
    error: null,
  })
}

export function useDayData() {
  const [state, setState] = useState(INITIAL)

  useEffect(() => {
    loadLists(setState, false)
  }, [])

  return { ...state, reload: () => loadLists(setState, true) }
}

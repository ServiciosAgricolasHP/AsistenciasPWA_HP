import { useEffect, useState } from 'react'
import { ALL_LISTS } from '../services/lists'
import { attempt } from '../utils/attempt'

const INITIAL = { status: 'loading', cycles: [], workers: [], prefixes: [], leaders: [], reads: 0, error: null }

// Baja las cuatro copias que el supervisor necesita en terreno. Sin señal
// salen de la caché de Firestore, y lo que nunca se bajó queda vacío: por eso
// el paso de preparar el día existe y se hace con red.
async function loadLists(setState, fresh) {
  setState((s) => ({ ...s, status: 'loading', error: null }))
  const { value, error } = await attempt(() => Promise.all(ALL_LISTS.map((l) => l.sync({ fresh }))))
  if (error) {
    setState((s) => ({ ...s, status: 'error', error }))
    return
  }
  const [cycles, workers, prefixes, leaders] = value
  setState({
    status: 'ready',
    cycles: cycles.data,
    workers: workers.data,
    prefixes: prefixes.data,
    leaders: leaders.data,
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

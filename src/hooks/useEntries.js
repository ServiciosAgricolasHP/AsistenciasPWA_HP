import { useEffect, useState } from 'react'
import { onSnapshot } from '../services/readMeter'
import { entriesRef } from '../services/attendanceSheets'

const NONE = []

// Las asistencias de una planilla, al día. `pending` dice si alguna todavía
// está encolada esperando señal, y cada una lleva el suyo.
export function useEntries(id) {
  const [state, setState] = useState({ entries: NONE, pending: false, ready: false, error: null })

  useEffect(() => {
    if (!id) return undefined
    return onSnapshot(
      entriesRef(id),
      { includeMetadataChanges: true },
      (snap) => {
        setState({
          entries: snap.docs.map((d) => ({ id: d.id, ...d.data(), pending: d.metadata.hasPendingWrites })),
          pending: snap.metadata.hasPendingWrites,
          ready: true,
          error: null,
        })
      },
      (error) => setState({ entries: NONE, pending: false, ready: true, error }),
    )
  }, [id])

  return state
}

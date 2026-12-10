import { useEffect, useState } from 'react'
import { doc } from 'firebase/firestore'
import { db } from '../firebase'
import { onSnapshot } from '../services/readMeter'
import { SHEETS } from '../services/attendanceSheets'

// La planilla, al día. Un listener y no una lectura suelta: lo que se escribe
// sin señal aparece al tiro desde la caché, y `pending` dice si todavía no
// llegó al servidor.
export function useSheet(id) {
  const [state, setState] = useState({ status: 'loading', sheet: null, pending: false, error: null })

  useEffect(() => {
    if (!id) return undefined
    return onSnapshot(
      doc(db, SHEETS, id),
      { includeMetadataChanges: true },
      (snap) => {
        setState({
          status: snap.exists() ? 'ready' : 'missing',
          sheet: snap.exists() ? { id: snap.id, ...snap.data() } : null,
          pending: snap.metadata.hasPendingWrites,
          error: null,
        })
      },
      (error) => setState({ status: 'error', sheet: null, pending: false, error }),
    )
  }, [id])

  return state
}

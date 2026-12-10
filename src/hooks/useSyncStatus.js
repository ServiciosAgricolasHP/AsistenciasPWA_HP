import { useSyncExternalStore } from 'react'
import { pendingCount, subscribePending } from '../services/pendingWrites'

// Cuántos cambios de esta sesión esperan señal.
export function usePendingWrites() {
  return useSyncExternalStore(subscribePending, pendingCount, () => 0)
}

function subscribeOnline(listener) {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

const isOnline = () => navigator.onLine

// Si el teléfono tiene red. Dice si hay señal, no si Firestore llegó: un
// cambio puede seguir pendiente con el teléfono conectado.
export function useOnline() {
  return useSyncExternalStore(subscribeOnline, isOnline, () => true)
}

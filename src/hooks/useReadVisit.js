import { useEffect } from 'react'
import { recordVisit } from '../services/readMeter'

// Anota en el registro de lecturas la visita a la pantalla, una vez por ruta.
export function useReadVisit(pathname) {
  useEffect(() => {
    recordVisit(pathname)
  }, [pathname])
}

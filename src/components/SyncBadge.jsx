import { useOnline, usePendingWrites } from '../hooks/useSyncStatus'

// Cómo va la subida, en cualquier pantalla: si hay señal y cuántos cambios
// quedan esperando. Con todo subido y con señal no dice nada: lo normal no
// necesita aviso.
export default function SyncBadge() {
  const pending = usePendingWrites()
  const online = useOnline()

  if (online && !pending) return null

  const text = !online
    ? pending === 0
      ? 'Sin señal · todo guardado en el teléfono'
      : `Sin señal · ${pending} ${pending === 1 ? 'cambio' : 'cambios'} esperando`
    : `Subiendo ${pending} ${pending === 1 ? 'cambio' : 'cambios'}…`

  return (
    <p
      data-export-hide
      className="rounded-lg bg-[var(--color-warning-soft)] px-3 py-1 text-xs text-[var(--color-warning)]"
    >
      {text}
    </p>
  )
}

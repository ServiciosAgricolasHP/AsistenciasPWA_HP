import { useAuth } from '../contexts/AuthContext'
import { roleLabel } from '../utils/userAccounts'

// Pantalla de arranque: se reemplaza por "Preparar el día" cuando entren las
// listas sincronizadas.
export default function Home() {
  const { displayName, user, logout } = useAuth()

  return (
    <main className="flex h-full flex-col p-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold">Asistencia HP</h1>
          <p className="truncate text-sm text-[var(--color-muted)]">
            {displayName} · {roleLabel(user?.role)}
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="min-h-[44px] shrink-0 rounded-lg border border-[var(--color-border)] px-3 text-sm"
        >
          Salir
        </button>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm text-[var(--color-muted)]">Asistencia diaria de la cuadrilla, en terreno.</p>
        <p className="text-xs text-[var(--color-muted)]">{__APP_VERSION__}</p>
      </div>
    </main>
  )
}

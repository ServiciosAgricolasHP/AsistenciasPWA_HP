import { useAuth } from '../contexts/AuthContext'
import { roleLabel } from '../utils/userAccounts'

// La cuenta inició sesión pero no entra: sin perfil, suspendida o con un rol
// de oficina. Muestra el correo, que es lo que un admin necesita para darle
// acceso desde Usuarios en TeRRa.
export default function NoAccess() {
  const { user, logout } = useAuth()

  const reason =
    user?.access === 'none'
      ? 'Esta cuenta todavía no tiene acceso.'
      : user?.access === 'disabled'
        ? 'Esta cuenta está suspendida.'
        : `Esta app es para las cuentas de Terreno, y esta es de ${roleLabel(user?.role)}.`

  return (
    <main className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="text-4xl">🔒</div>
      <h1 className="text-lg font-semibold">Sin acceso</h1>
      <p className="text-sm text-[var(--color-muted)]">{reason}</p>
      <p className="text-sm">
        Pídele a un administrador que le dé acceso a
        <br />
        <span className="font-medium break-all">{user?.email || 'esta cuenta'}</span>
      </p>
      <button
        type="button"
        onClick={logout}
        className="mt-2 min-h-[44px] rounded-lg border border-[var(--color-border)] px-4 text-sm"
      >
        Salir
      </button>
    </main>
  )
}

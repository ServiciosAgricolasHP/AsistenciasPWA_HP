import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { attempt } from '../utils/attempt'
import { errorText } from '../utils/errorText'

const field =
  'mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 text-base outline-none focus:border-[var(--color-accent)] min-h-[44px]'

// Las cuentas las crea un administrador desde Usuarios en TeRRa: acá no hay
// registro.
export default function Login() {
  const { login, user } = useAuth()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/hoy'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={from} replace />

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const { error: err } = await attempt(() => login(email.trim(), password))
    if (err) setError(errorText(err, 'No se pudo iniciar sesión.'))
    setBusy(false)
  }

  return (
    <main className="flex h-full flex-col justify-center px-5 py-8">
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="text-4xl">📋</div>
          <h1 className="mt-2 text-xl font-semibold">Asistencia HP</h1>
          <p className="text-sm text-[var(--color-muted)]">Asistencia diaria de la cuadrilla</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm text-[var(--color-muted)]">
            Correo
            <input
              type="email"
              required
              autoComplete="username"
              inputMode="email"
              autoCapitalize="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={field}
            />
          </label>

          <label className="block text-sm text-[var(--color-muted)]">
            Contraseña
            <input
              type="password"
              required
              minLength={6}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={field}
            />
          </label>

          {error && (
            <p className="rounded-lg bg-[var(--color-danger-soft)] px-3 py-2 text-sm text-[var(--color-danger)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] w-full rounded-lg bg-[var(--color-accent)] px-4 text-base font-medium text-white disabled:opacity-60"
          >
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[var(--color-muted)]">
          Las cuentas las crea la oficina. Si no puedes entrar, avísale a un administrador.
        </p>
      </div>
    </main>
  )
}

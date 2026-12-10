// La espera mientras se resuelve la sesión y el perfil.
export default function ScreenLoader({ label = 'Cargando…' }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6">
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-accent)]"
        role="status"
        aria-label={label}
      />
      <p className="text-sm text-[var(--color-muted)]">{label}</p>
    </div>
  )
}

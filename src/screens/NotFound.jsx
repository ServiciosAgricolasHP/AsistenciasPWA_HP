import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-xl font-semibold">Esta página no existe</h1>
      <Link to="/hoy" className="text-sm text-[var(--color-accent)] underline">
        Volver a la planilla del día
      </Link>
    </main>
  )
}

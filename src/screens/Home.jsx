// Pantalla de arranque: se reemplaza por "Preparar el día" cuando entren el
// inicio de sesión y las listas sincronizadas.
export default function Home() {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-xl font-semibold">Asistencia HP</h1>
      <p className="text-sm text-[var(--color-muted)]">
        Asistencia diaria de la cuadrilla, en terreno.
      </p>
      <p className="text-xs text-[var(--color-muted)]">{__APP_VERSION__}</p>
    </main>
  )
}

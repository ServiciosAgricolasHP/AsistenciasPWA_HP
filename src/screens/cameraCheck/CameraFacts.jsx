import { controlRows, resolutionText } from '../../utils/cameraFacts'

const NONE = {}

function Fact({ name, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[var(--color-border)] py-1.5 last:border-0">
      <dt className="shrink-0 text-sm text-[var(--color-muted)]">{name}</dt>
      <dd className="break-all text-right text-sm">{value}</dd>
    </div>
  )
}

// Lo que entregó la cámara que se abrió y qué deja controlar. Un lente de foco
// fijo se delata acá: no ofrece enfoque.
export default function CameraFacts({ camera = NONE, decoder = '' }) {
  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
      <h2 className="mb-1 text-sm font-medium">La cámara que se abrió</h2>
      <dl>
        <Fact name="Etiqueta" value={camera.label || 'sin etiqueta'} />
        <Fact name="Resolución" value={resolutionText(camera.settings)} />
        <Fact name="Decodificador" value={decoder || 'ninguno'} />
        {controlRows(camera.capabilities).map((row) => (
          <Fact key={row.name} name={row.name} value={row.value} />
        ))}
      </dl>
    </section>
  )
}

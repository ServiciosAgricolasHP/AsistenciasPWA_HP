// Los estilos de los campos y botones, compartidos por las pantallas. Todo lo
// que se toca mide al menos 44 px: la app se usa de pie y con una mano.

export const FIELD =
  'mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 text-base text-[var(--color-text)] outline-none focus:border-[var(--color-accent)] min-h-[44px]'

export const LABEL = 'block text-sm text-[var(--color-muted)]'

export const PRIMARY_BTN =
  'min-h-[44px] w-full rounded-lg bg-[var(--color-accent)] px-4 text-base font-medium text-white disabled:opacity-60'

export const GHOST_BTN =
  'min-h-[44px] rounded-lg border border-[var(--color-border)] px-4 text-sm text-[var(--color-text)] disabled:opacity-60'

export const CHIP =
  'min-h-[36px] rounded-full border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 text-sm text-[var(--color-text)]'

export const ERROR_BOX = 'rounded-lg bg-[var(--color-danger-soft)] px-3 py-2 text-sm text-[var(--color-danger)]'

export const WARN_BOX = 'rounded-lg bg-[var(--color-warning-soft)] px-3 py-2 text-sm text-[var(--color-warning)]'

import { toBlob } from 'html-to-image'

// Captura un nodo a PNG, completo y en tema claro.
//
// Clona el nodo en un contenedor fuera de pantalla, le redefine las variables
// de color y lo captura ahí: el nodo original no se toca, así que la pantalla
// no parpadea. Copiado de `src/utils/imageCapture.js` de TeRRaAdmin, sin el
// portapapeles ni la impresión, que esta app no usa.

// Paleta del tema claro, la de `:root` en src/index.css. La imagen sale
// siempre con estos colores, sea cual sea el tema del teléfono: el clon
// redefine las variables y todo lo que pinta con `var(--color-*)` las toma.
// Si cambia el tema claro, cambia esta lista (`imageCapture.test.js`).
export const LIGHT_PALETTE = {
  '--color-bg': '#ffffff',
  '--color-surface': '#ffffff',
  '--color-surface-2': '#f4f4f5',
  '--color-border': '#e4e4e7',
  '--color-text': '#18181b',
  '--color-muted': '#71717a',
  '--color-accent': '#16a34a',
  '--color-accent-soft': '#dcfce7',
  '--color-success': '#16a34a',
  '--color-success-soft': '#dcfce7',
  '--color-warning': '#d97706',
  '--color-warning-soft': '#fef3c7',
  '--color-danger': '#dc2626',
  '--color-danger-soft': '#fee2e2',
}

// Atributo de los controles que no van en la imagen (botones, avisos de
// pantalla). Se pone en el JSX y esos nodos salen del clon antes de medir.
export const EXPORT_HIDE_ATTR = 'data-export-hide'

export function cloneForExport(node) {
  const clone = node.cloneNode(true)
  clone.querySelectorAll(`[${EXPORT_HIDE_ATTR}]`).forEach((el) => el.remove())
  return clone
}

// El PNG del nodo, como Blob: es lo que se comparte como archivo y lo que se
// descarga.
export async function captureBlob(node, options = {}) {
  if (!node) throw new Error('No hay nada que capturar')
  const clone = cloneForExport(node)
  const wrapper = document.createElement('div')
  wrapper.style.cssText =
    'position: fixed; left: -99999px; top: 0; pointer-events: none; background: #ffffff; z-index: -1;'
  // Fondo y colores explícitos: el nodo original hereda los del tema del
  // teléfono, que puede ser oscuro. El color del texto se fija aparte porque
  // se hereda ya resuelto.
  clone.style.background = '#ffffff'
  for (const [name, value] of Object.entries(LIGHT_PALETTE)) clone.style.setProperty(name, value)
  clone.style.color = LIGHT_PALETTE['--color-text']
  clone.style.colorScheme = 'light'
  wrapper.appendChild(clone)
  document.body.appendChild(wrapper)
  try {
    // Un frame para que el reflow del clon se aplique antes de medir.
    await new Promise((r) => requestAnimationFrame(r))
    const blob = await toBlob(clone, {
      backgroundColor: '#ffffff',
      pixelRatio: 2,
      ...options,
      width: clone.scrollWidth,
      height: clone.scrollHeight,
    })
    if (!blob) throw new Error('No se pudo generar la imagen')
    return blob
  } finally {
    if (wrapper.parentNode) document.body.removeChild(wrapper)
  }
}

// Descarga un PNG ya capturado. Es el respaldo de compartir: en un navegador
// sin `navigator.share` la imagen baja a la carpeta de descargas.
export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.download = fileName
  link.href = url
  link.click()
  // El objeto se suelta después del clic, no antes: Safari lee la URL tarde.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

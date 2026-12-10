import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { attempt } from '../../utils/attempt'
import { captureBlob, downloadBlob } from '../../utils/imageCapture'

const NONE = []
const START = { revision: null, images: NONE, error: null }

// Las imágenes de la planilla, listas antes de que nadie toque Compartir.
//
// Se generan al abrir el panel y no al apretar el botón porque
// `navigator.share` vale solo si se llama dentro del toque: capturar primero
// deja la llamada fuera del gesto y Safari la rechaza. `revision` es lo que
// las vuelve a generar cuando cambia lo que muestran, y lo que dice si las
// que hay son las de ahora.
export function useShareImage({ containerRef, revision, nameOf }) {
  const [done, setDone] = useState(START)
  const urlsRef = useRef(NONE)

  const build = useEffectEvent(async (token) => {
    const nodes = Array.from(containerRef.current?.querySelectorAll('[data-sheet-page]') || NONE)
    const { value: images, error } = await attempt(async () => {
      const out = []
      for (let i = 0; i < nodes.length; i += 1) {
        const blob = await captureBlob(nodes[i])
        const name = nameOf(i)
        out.push({ name, blob, url: URL.createObjectURL(blob), file: new File([blob], name, { type: 'image/png' }) })
      }
      return out
    })
    if (token.cancelled) {
      for (const image of images || NONE) URL.revokeObjectURL(image.url)
      return
    }
    for (const url of urlsRef.current) URL.revokeObjectURL(url)
    urlsRef.current = error ? NONE : images.map((image) => image.url)
    setDone({ revision, images: error ? NONE : images, error })
  })

  useEffect(() => {
    const token = { cancelled: false }
    build(token)
    return () => {
      token.cancelled = true
    }
  }, [revision])

  // Las vistas previas se sueltan al cerrar el panel.
  useEffect(
    () => () => {
      for (const url of urlsRef.current) URL.revokeObjectURL(url)
    },
    [],
  )

  // Mientras las imágenes no sean las de este `revision`, lo que hay es lo de
  // antes: ni se muestra ni se comparte.
  const current = done.revision === revision
  const images = current && !done.error ? done.images : NONE
  const status = !current ? 'working' : done.error ? 'error' : 'ready'

  const download = () => {
    for (const image of images) downloadBlob(image.blob, image.name)
  }

  // Comparte las imágenes como archivos. Sin la hoja de compartir del
  // teléfono —un navegador de escritorio— las descarga, que es el respaldo.
  const share = async (text) => {
    const files = images.map((image) => image.file)
    if (!files.length) return { ok: false }
    const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files })
    if (!canShare) {
      download()
      return { ok: true, downloaded: true }
    }
    const { error } = await attempt(() => navigator.share({ files, text }))
    // Cerrar la hoja de compartir sin elegir nada no es un error.
    if (error && error.name !== 'AbortError') return { ok: false, error }
    return { ok: true }
  }

  return { status, images, error: current ? done.error : null, share, download }
}

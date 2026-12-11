import { describe, expect, it } from 'vitest'
import { SCAN_BOX, scanBoxOf } from './scanBox'

describe('scanBoxOf', () => {
  it('recorta el cuadrado del centro de una imagen acostada', () => {
    expect(scanBoxOf(1920, 1080)).toEqual({ x: 582, y: 162, side: 756 })
  })

  it('recorta el cuadrado del centro de una imagen de pie', () => {
    expect(scanBoxOf(1080, 1920)).toEqual({ x: 162, y: 582, side: 756 })
  })

  it('deja el cuadro centrado: sobra lo mismo a cada lado', () => {
    const { x, y, side } = scanBoxOf(1280, 720)
    expect(1280 - side - x).toBe(x)
    expect(720 - side - y).toBe(y)
  })

  it('con la fracción completa toma el lado corto entero', () => {
    expect(scanBoxOf(1280, 720, 1)).toEqual({ x: 280, y: 0, side: 720 })
  })

  it('sin medidas no hay cuadro: los primeros cuadros de la cámara vienen en cero', () => {
    expect(scanBoxOf(0, 0)).toBe(null)
    expect(scanBoxOf(640, 0)).toBe(null)
  })

  it('el cuadro es más chico que la imagen, para que se vea el marco', () => {
    expect(SCAN_BOX).toBeGreaterThan(0)
    expect(SCAN_BOX).toBeLessThan(1)
  })
})

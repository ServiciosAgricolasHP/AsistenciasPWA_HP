import { describe, expect, it } from 'vitest'
import { cameraIndex, cameraName, isExtraLens, mainCamera, pickableCameras } from './cameras'

// Las etiquetas son las que entregan los dos sistemas.
const ANDROID = [
  { kind: 'videoinput', deviceId: 'a0', label: 'camera2 0, facing back' },
  { kind: 'videoinput', deviceId: 'a1', label: 'camera2 1, facing front' },
  { kind: 'videoinput', deviceId: 'a2', label: 'camera2 2, facing back' },
  { kind: 'videoinput', deviceId: 'a3', label: 'camera2 3, facing back' },
  { kind: 'audioinput', deviceId: 'mic', label: 'Micrófono' },
]

const IPHONE = [
  { kind: 'videoinput', deviceId: 'i0', label: 'Front Camera' },
  { kind: 'videoinput', deviceId: 'i1', label: 'Back Dual Wide Camera' },
  { kind: 'videoinput', deviceId: 'i2', label: 'Back Camera' },
  { kind: 'videoinput', deviceId: 'i3', label: 'Back Ultra Wide Camera' },
]

describe('pickableCameras', () => {
  it('en Android pone la cámara principal de atrás primero', () => {
    expect(pickableCameras(ANDROID).map((c) => c.deviceId)).toEqual(['a0', 'a2', 'a3', 'a1'])
  })

  it('en el iPhone prefiere la cámara de atrás sola, no la que combina lentes', () => {
    expect(pickableCameras(IPHONE).map((c) => c.deviceId)).toEqual(['i2', 'i1', 'i3', 'i0'])
  })

  it('deja fuera lo que no es cámara', () => {
    expect(pickableCameras(ANDROID).some((c) => c.deviceId === 'mic')).toBe(false)
  })

  it('sin etiquetas respeta el orden en que vienen', () => {
    const sinPermiso = [
      { kind: 'videoinput', deviceId: 'x', label: '' },
      { kind: 'videoinput', deviceId: 'y', label: '' },
    ]
    expect(pickableCameras(sinPermiso).map((c) => c.deviceId)).toEqual(['x', 'y'])
  })

  it('sin cámaras devuelve una lista vacía', () => {
    expect(pickableCameras([])).toEqual([])
    expect(pickableCameras()).toEqual([])
  })
})

describe('mainCamera', () => {
  it('es la principal de atrás', () => {
    expect(mainCamera(ANDROID)).toBe('a0')
    expect(mainCamera(IPHONE)).toBe('i2')
  })

  it('sin cámaras es vacío, y ahí el navegador elige', () => {
    expect(mainCamera([])).toBe('')
  })
})

describe('isExtraLens', () => {
  it('reconoce los lentes extra por el nombre y por el número', () => {
    expect(isExtraLens('Back Ultra Wide Camera')).toBe(true)
    expect(isExtraLens('camera2 2, facing back')).toBe(true)
    expect(isExtraLens('camera2 0, facing back')).toBe(false)
    expect(isExtraLens('Back Camera')).toBe(false)
    expect(isExtraLens('')).toBe(false)
  })
})

describe('cameraIndex', () => {
  it('saca el número de la etiqueta de Android', () => {
    expect(cameraIndex('camera2 3, facing back')).toBe(3)
    expect(cameraIndex('Back Camera')).toBe(null)
  })
})

describe('cameraName', () => {
  it('nombra el lente cuando la etiqueta lo dice', () => {
    expect(cameraName('Back Ultra Wide Camera')).toBe('Gran angular')
    expect(cameraName('Back Telephoto Camera')).toBe('Teleobjetivo')
    expect(cameraName('camera2 1, facing front')).toBe('Adelante')
  })

  it('a las de atrás sin nombre propio las numera', () => {
    expect(cameraName('camera2 0, facing back', 1)).toBe('Atrás')
    expect(cameraName('camera2 2, facing back', 2)).toBe('Atrás 2')
  })
})

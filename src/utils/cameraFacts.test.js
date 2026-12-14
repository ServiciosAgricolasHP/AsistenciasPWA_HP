import { describe, expect, it } from 'vitest'
import { controlRows, focusText, rangeText, reportLines, resolutionText } from './cameraFacts'

// Lo que entrega un teléfono con todos los controles.
const FULL = {
  focusMode: ['continuous', 'single-shot', 'manual'],
  focusDistance: { min: 0.1, max: 10, step: 0.01 },
  pointsOfInterest: true,
  zoom: { min: 1, max: 8.333333, step: 0.1 },
  torch: true,
}

describe('controlRows', () => {
  it('dice qué soporta el teléfono', () => {
    expect(controlRows(FULL)).toEqual([
      { name: 'Enfoque', value: 'continuo, un disparo, a mano' },
      { name: 'Distancia de enfoque', value: '0.1 a 10' },
      { name: 'Punto de enfoque', value: 'sí' },
      { name: 'Zoom', value: '1 a 8.33' },
      { name: 'Linterna', value: 'sí' },
    ])
  })

  it('sin capacidades dice que no las ofrece, y no se cae', () => {
    expect(controlRows().every((row) => row.value === 'no lo ofrece')).toBe(true)
    expect(controlRows({}).length).toBe(5)
  })
})

describe('rangeText', () => {
  it('muestra el rango, y un rango de un solo valor como ese valor', () => {
    expect(rangeText({ min: 1, max: 4 })).toBe('1 a 4')
    expect(rangeText({ min: 2, max: 2 })).toBe('2')
    expect(rangeText({ max: 4 })).toBe('no lo ofrece')
    expect(rangeText(undefined)).toBe('no lo ofrece')
  })
})

describe('resolutionText', () => {
  it('es lo que entregó la cámara', () => {
    expect(resolutionText({ width: 1920, height: 1080 })).toBe('1920 × 1080')
    expect(resolutionText({})).toBe('no la informa')
    expect(resolutionText()).toBe('no la informa')
  })
})

describe('focusText', () => {
  it('traduce los modos y deja pasar uno que no conoce', () => {
    expect(focusText(['continuous'])).toBe('continuo')
    expect(focusText(['otro-modo'])).toBe('otro-modo')
    expect(focusText([])).toBe('no lo ofrece')
  })
})

describe('reportLines', () => {
  it('arma el informe que se manda por mensaje', () => {
    const report = {
      decoder: 'ZXing',
      camera: { label: 'Back Camera', settings: { width: 1280, height: 720 }, capabilities: {} },
      cameras: [
        { name: 'Atrás', label: 'Back Camera' },
        { name: 'Gran angular', label: 'Back Ultra Wide Camera' },
      ],
    }
    expect(reportLines(report)).toEqual([
      'Decodificador: ZXing',
      'Cámara abierta: Back Camera',
      'Resolución: 1280 × 720',
      'Enfoque: no lo ofrece',
      'Distancia de enfoque: no lo ofrece',
      'Punto de enfoque: no lo ofrece',
      'Zoom: no lo ofrece',
      'Linterna: no lo ofrece',
      'Cámaras del teléfono: Atrás (Back Camera) · Gran angular (Back Ultra Wide Camera)',
    ])
  })

  it('sin informe no se cae', () => {
    expect(reportLines()[0]).toBe('Decodificador: ninguno')
  })
})

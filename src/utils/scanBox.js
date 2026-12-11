// El cuadro que se lee de cada imagen de la cámara: el cuadrado del centro.
//
// El recuadro de la cámara es cuadrado y el video entra con `object-cover`, así
// que lo que se ve en pantalla es el cuadrado del centro de la imagen. El
// cuadro que se dibuja encima mide `SCAN_BOX` de ese lado, y es exactamente lo
// que se decodifica: lo que se lee es lo que se ve.

// El lado del cuadro, como fracción del lado corto de la imagen. Lo usan la
// cámara (`services/scanner.js`) y el cuadro que dibuja `ScanPanel`.
export const SCAN_BOX = 0.7

// `{ x, y, side }` en puntos de la imagen, o `null` si todavía no tiene medidas:
// los primeros cuadros de la cámara vienen en cero. Sirve igual con la imagen
// acostada o de pie, porque sale del lado más corto.
export function scanBoxOf(width, height, fraction = SCAN_BOX) {
  if (!width || !height) return null
  const side = Math.round(Math.min(width, height) * fraction)
  return { x: Math.round((width - side) / 2), y: Math.round((height - side) / 2), side }
}

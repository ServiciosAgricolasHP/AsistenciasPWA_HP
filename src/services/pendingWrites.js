// Cuántos cambios de esta sesión siguen esperando señal.
//
// Una escritura sin red se aplica en la caché al tiro y su promesa **no se
// resuelve** hasta que llega al servidor: contar esas promesas es contar lo
// que falta por subir. Lo que quedó encolado de una sesión anterior Firestore
// lo sube igual, pero no se cuenta acá: el navegador no lo expone.

let pending = 0
const listeners = new Set()

function emit() {
  for (const fn of listeners) fn()
}

// Suma el cambio a la cuenta y lo descuenta cuando sube o se rechaza.
export function trackWrite(promise) {
  pending += 1
  emit()
  const done = () => {
    pending = Math.max(0, pending - 1)
    emit()
  }
  promise.then(done, done)
  return promise
}

export const pendingCount = () => pending

export function subscribePending(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

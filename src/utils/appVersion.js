// La versión que muestra la pantalla y que viaja en el registro de lecturas.
//
// `__APP_VERSION__` la define Vite al construir (ver `vite.config.js`): el
// número mayor sale de `package.json` y el segundo es la cantidad de commits.
// En un test, donde no está definida, queda vacía.
export const APP_VERSION = typeof __APP_VERSION__ === 'undefined' ? '' : __APP_VERSION__

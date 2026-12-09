import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// El path base tiene que calzar letra por letra con la URL de GitHub Pages y
// con el `basename` del router (src/App.jsx): si no, la página sale en blanco.
const BASE = '/AsistenciasPWA_HP/'

// Versión del encabezado: mayor y menor salen del "version" de package.json; el
// último número es la cantidad de commits, sin contar merges, desde el último
// commit que cambió esa línea. Fuera de un repo git, o con un historial
// incompleto (un clone shallow en CI), el conteo vale 0 y el build no falla.
const pkgVersion = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version
const [major, minor] = pkgVersion.split('.')
const git = (args) => execFileSync('git', args, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
const commitCount = (() => {
  try {
    const base = git(['log', '-1', '--format=%H', '-G"version":', '--', 'package.json'])
    return (base && git(['rev-list', '--count', '--no-merges', `${base}..HEAD`])) || '0'
  } catch {
    return '0'
  }
})()
const APP_VERSION = `v${major}.${minor}.${commitCount}`
const branch = (() => {
  try {
    return git(['rev-parse', '--abbrev-ref', 'HEAD'])
  } catch {
    return ''
  }
})()

// Inyecta la versión como `__APP_VERSION__`. En el servidor de desarrollo lleva
// la rama ("v0.1.4 · develop"), así el encabezado no la confunde con una
// versión publicada.
const appVersion = () => ({
  name: 'app-version',
  config: (_, { command }) => ({
    define: {
      __APP_VERSION__: JSON.stringify(command === 'serve' && branch ? `${APP_VERSION} · ${branch}` : APP_VERSION),
    },
  }),
})

export default defineConfig({
  base: BASE,
  plugins: [
    appVersion(),
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
    tailwindcss(),
    VitePWA({
      // autoUpdate: el service worker se actualiza solo con cada deploy, sin
      // preguntarle a quien está pasando lista.
      registerType: 'autoUpdate',
      includeAssets: ['404.html'],
      manifest: {
        name: 'Asistencia HP',
        short_name: 'Asistencia',
        description: 'Asistencia diaria de la cuadrilla, en terreno',
        lang: 'es',
        dir: 'ltr',
        theme_color: '#16a34a',
        background_color: '#ffffff',
        display: 'standalone',
        // Vertical: la planilla se pasa de pie y con una mano.
        orientation: 'portrait',
        scope: BASE,
        start_url: BASE,
        icons: [
          { src: 'icon.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        // Precachea solo lo estable (imágenes, fuentes, íconos). JS, CSS y HTML
        // cambian de nombre en cada deploy: un index.js precacheado apuntaría a
        // chunks que el deploy nuevo ya borró. Esos van por NetworkFirst.
        globPatterns: ['**/*.{ico,png,svg,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // El SW nuevo toma las pestañas abiertas apenas se activa.
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: null,
        runtimeCaching: [
          {
            // HTML, JS y CSS de la app: con red trae lo último; si la red falla
            // o tarda más de 3 s, usa la caché. Es lo que la deja abrir en una
            // faena sin señal.
            urlPattern: ({ request }) =>
              request.destination === 'document' ||
              request.destination === 'script' ||
              request.destination === 'style',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'app-shell',
              networkTimeoutSeconds: 3,
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 7 },
            },
          },
        ],
      },
      devOptions: {
        // El SW interfiere con HMR.
        enabled: false,
      },
    }),
  ],
})

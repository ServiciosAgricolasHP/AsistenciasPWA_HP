import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

// Un deploy nuevo cambia el nombre de los chunks, y una pestaña abierta desde
// antes pide uno que ya no está. Recargar es lo único que la recupera.
window.addEventListener('vite:preloadError', () => window.location.reload())

registerSW({ immediate: true })

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

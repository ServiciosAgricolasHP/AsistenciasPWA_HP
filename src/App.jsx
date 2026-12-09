import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Home from './screens/Home.jsx'
import NotFound from './screens/NotFound.jsx'

// El basename tiene que calzar con el `base` de vite.config.js.
export default function App() {
  return (
    <BrowserRouter basename="/AsistenciasPWA_HP">
      <Routes>
        <Route path="/" element={<Navigate to="/hoy" replace />} />
        <Route path="/hoy" element={<Home />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

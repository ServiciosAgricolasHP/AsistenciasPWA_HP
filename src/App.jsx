import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { AuthProvider } from './contexts/AuthProvider.jsx'
import CameraCheck from './screens/CameraCheck.jsx'
import Login from './screens/Login.jsx'
import Sheet from './screens/Sheet.jsx'
import Today from './screens/Today.jsx'
import NotFound from './screens/NotFound.jsx'

// El basename tiene que calzar con el `base` de vite.config.js.
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename="/AsistenciasPWA_HP">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/hoy" replace />} />
          <Route
            path="/hoy"
            element={
              <ProtectedRoute>
                <Today />
              </ProtectedRoute>
            }
          />
          <Route
            path="/planilla/:id"
            element={
              <ProtectedRoute>
                <Sheet />
              </ProtectedRoute>
            }
          />
          <Route
            path="/camara"
            element={
              <ProtectedRoute>
                <CameraCheck />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

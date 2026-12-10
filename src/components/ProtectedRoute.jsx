import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useReadVisit } from '../hooks/useReadVisit'
import NoAccess from '../screens/NoAccess.jsx'
import ScreenLoader from './ScreenLoader.jsx'

// Pide sesión, perfil con acceso y un rol al que esta app le abre. Lo que cada
// rol puede leer y escribir lo deciden las reglas de Firestore, no esta
// pantalla.
export default function ProtectedRoute({ children }) {
  const { user, loading, allowed } = useAuth()
  const location = useLocation()
  useReadVisit(location.pathname)

  if (loading) return <ScreenLoader />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (!allowed) return <NoAccess />

  return children
}

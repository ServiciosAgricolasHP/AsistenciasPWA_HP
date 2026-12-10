import { useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc } from 'firebase/firestore'
import { getDoc } from '../services/readMeter'
import { auth, db } from '../firebase'
import { accessOf, appAllows } from '../utils/userAccounts'
import { AuthContext, ROLES } from './AuthContext'

// El perfil entero de `users/{uid}`, con `access` ("ok", "none" sin perfil o
// "disabled" suspendida) y el rol en minúsculas.
async function loadProfile(user) {
  const snap = await getDoc(doc(db, 'users', user.uid))
  if (!snap.exists()) {
    return { uid: user.uid, email: user.email, role: null, access: accessOf(null) }
  }
  const data = snap.data()
  const role = String(data.role || ROLES.USER).toLowerCase()
  return { ...data, uid: user.uid, email: user.email, role, access: accessOf(data) }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    return onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null)
        setLoading(false)
        return
      }
      // Sin señal, leer el perfil sale de la caché de Firestore. La primera
      // vez en un teléfono nuevo no está, y sin perfil la app no deja entrar:
      // la cuenta se estrena con señal.
      const snap = await loadProfile(fbUser).catch(() => null)
      setUser(snap || { uid: fbUser.uid, email: fbUser.email, role: null, access: 'none' })
      setLoading(false)
    })
  }, [])

  const login = (email, password) => signInWithEmailAndPassword(auth, email, password)
  const logout = () => signOut(auth)

  const hasAccess = user?.access === 'ok'
  const allowed = hasAccess && appAllows(user?.role)

  // Con qué nombre queda firmado lo que carga: el alias del perfil o, sin
  // alias, el correo. Es lo que ve la oficina al lado de la planilla.
  const displayName = user ? user.alias || user.email || user.uid : ''

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasAccess, allowed, displayName }}>
      {children}
    </AuthContext.Provider>
  )
}

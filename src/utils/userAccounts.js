// El perfil `users/{uid}` decide el acceso y el rol. Estos predicados son los
// mismos que aplica `firestore.rules` en el repo TeRRaAdmin.

// El rol de las supervisoras de terreno, que es el de esta app. El valor
// guardado es `harvest` y no cambia: lo comparan las reglas y la función que
// pone la marca `appAccess` en TeRRa.
export function isHarvestRole(role) {
  return String(role || '').toLowerCase() === 'harvest'
}

export function isAdminRole(role) {
  return String(role || '').toLowerCase() === 'admin'
}

// Un rol que no es admin ni de terreno cuenta como usuario.
export function roleLabel(role) {
  if (isAdminRole(role)) return 'Admin'
  return isHarvestRole(role) ? 'Terreno' : 'Usuario'
}

// "ok" | "none" (sin perfil) | "disabled" (suspendida).
export function accessOf(profile) {
  if (!profile) return 'none'
  return profile.disabled === true ? 'disabled' : 'ok'
}

// Quién pasa la puerta de la app: una cuenta de terreno, y un admin, que
// necesita ver lo mismo que ve el supervisor. Las reglas igual le dejan a una
// cuenta de oficina escribir una planilla; lo que decide acá es solo a quién
// le abre la app.
export function appAllows(role) {
  return isHarvestRole(role) || isAdminRole(role)
}

// La empresa que firma la planilla. Su razón social y su RUT van en el pie de
// la imagen y salen de `companies`, que es donde TeRRa las configura: no se
// escriben en el código.

const nameOf = (company) => String(company?.alias || company?.razonSocial || '')

// Las empresas que se pueden elegir, ordenadas como se muestran.
export function enabledCompanies(companies) {
  return (companies || [])
    .filter((c) => c?.enabled !== false)
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'es'))
}

// Con cuál sale la imagen: la que este teléfono eligió la última vez y, si no
// eligió ninguna o ya no está, la primera. Con una sola empresa configurada
// nunca hay nada que elegir.
export function companyForSheet(companies, savedId) {
  const list = enabledCompanies(companies)
  return list.find((c) => c.id === savedId) || list[0] || null
}

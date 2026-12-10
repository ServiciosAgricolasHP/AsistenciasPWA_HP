import { describe, it, expect } from 'vitest'
import { accessOf, appAllows, isAdminRole, isHarvestRole, roleLabel } from './userAccounts'

describe('los roles', () => {
  it('compara el rol sin distinguir mayúsculas', () => {
    expect(isHarvestRole('harvest')).toBe(true)
    expect(isHarvestRole('HARVEST')).toBe(true)
    expect(isHarvestRole('Harvest')).toBe(true)
    expect(isAdminRole('Admin')).toBe(true)
  })

  it('un rol que no está cuenta como usuario', () => {
    expect(isHarvestRole('')).toBe(false)
    expect(isHarvestRole(null)).toBe(false)
    expect(isHarvestRole('cosecha')).toBe(false)
    expect(roleLabel('otra cosa')).toBe('Usuario')
    expect(roleLabel(undefined)).toBe('Usuario')
  })

  it('en pantalla el rol de terreno se llama Terreno', () => {
    expect(roleLabel('harvest')).toBe('Terreno')
    expect(roleLabel('admin')).toBe('Admin')
    expect(roleLabel('user')).toBe('Usuario')
  })
})

describe('accessOf', () => {
  it('sin perfil no hay acceso', () => {
    expect(accessOf(null)).toBe('none')
    expect(accessOf(undefined)).toBe('none')
  })

  it('suspendida solo con disabled exactamente true', () => {
    expect(accessOf({ disabled: true })).toBe('disabled')
    expect(accessOf({ disabled: 'true' })).toBe('ok')
    expect(accessOf({ disabled: false })).toBe('ok')
    expect(accessOf({})).toBe('ok')
  })
})

describe('appAllows', () => {
  it('abre a terreno y a un admin', () => {
    expect(appAllows('harvest')).toBe(true)
    expect(appAllows('admin')).toBe(true)
  })

  it('una cuenta de oficina no abre esta app', () => {
    expect(appAllows('user')).toBe(false)
    expect(appAllows('')).toBe(false)
  })
})

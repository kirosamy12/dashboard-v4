import { ROLES, PERMISSIONS } from './constants'

export function hasPermission(user, permission) {
  if (!user) return false
  if (user.role === ROLES.SUPER_ADMIN) return true
  return user.permissions?.includes(permission) ?? false
}

export function hasAllPermissions(user, permissions) {
  return permissions.every(p => hasPermission(user, p))
}

export function hasAnyPermission(user, permissions) {
  return permissions.some(p => hasPermission(user, p))
}

export function canEditProduct(user, product) {
  if (hasPermission(user, PERMISSIONS.EDIT_ANY_PRODUCT)) return true
  if (hasPermission(user, PERMISSIONS.EDIT_OWN_PRODUCT)) {
    return product?.brandId === user?.brandId
  }
  return false
}

export function canViewOrder(user, order) {
  if (hasPermission(user, PERMISSIONS.VIEW_ALL_ORDERS)) return true
  if (hasPermission(user, PERMISSIONS.VIEW_OWN_ORDERS)) {
    return order?.items?.some(item => item.brandId === user?.brandId)
  }
  return false
}

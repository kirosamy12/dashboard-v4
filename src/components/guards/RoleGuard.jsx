import { useAdminAuth } from '../../context/AdminAuthContext'

export default function RoleGuard({ permission, permissions, any = false, children, fallback = null }) {
  const { hasPermission, hasAllPermissions, hasAnyPermission } = useAdminAuth()

  if (permission && !hasPermission(permission)) return fallback
  if (permissions) {
    const ok = any ? hasAnyPermission(permissions) : hasAllPermissions(permissions)
    if (!ok) return fallback
  }
  return children
}

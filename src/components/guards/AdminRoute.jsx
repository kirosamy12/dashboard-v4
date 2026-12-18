import { Navigate, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../../context/AdminAuthContext'

export default function AdminRoute({ children, permission, permissions, any = false }) {
  const { user, loading, hasPermission, hasAllPermissions, hasAnyPermission } = useAdminAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-neutral-900 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500">جاري التحقق...</p>
        </div>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" state={{ from: location }} replace />

  if (permission && !hasPermission(permission)) {
    return <Navigate to="/unauthorized" replace />
  }

  if (permissions) {
    const allowed = any ? hasAnyPermission(permissions) : hasAllPermissions(permissions)
    if (!allowed) return <Navigate to="/unauthorized" replace />
  }

  return children
}

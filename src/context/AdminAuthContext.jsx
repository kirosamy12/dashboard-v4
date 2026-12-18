import { createContext, useContext, useState, useEffect } from 'react'
import api from '../lib/api'
import { hasPermission, hasAllPermissions, hasAnyPermission } from '../utils/permissions'

const AdminAuthContext = createContext(null)

export function AdminAuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  // على بداية التطبيق: تحقق من الـ token المحفوظ
  useEffect(() => {
    const token  = localStorage.getItem('admin_token')
    const stored = localStorage.getItem('admin_user')
    if (token && stored) {
      try {
        setUser(JSON.parse(stored))
      } catch {
        localStorage.removeItem('admin_token')
        localStorage.removeItem('admin_user')
      }
    }
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    // POST /api/admin/auth/login
    const res = await api.post('/admin/auth/login', { email, password })
    // res = { success: true, data: { token, user } }
    const { token, user: userData } = res.data

    // Normalize role إلى lowercase عشان يتوافق مع constants.js
    const normalizedUser = {
      ...userData,
      role: userData.role?.toLowerCase(),
    }

    localStorage.setItem('admin_token', token)
    localStorage.setItem('admin_user', JSON.stringify(normalizedUser))
    setUser(normalizedUser)
    return normalizedUser
  }

  const logout = async () => {
    try {
      await api.post('/admin/auth/logout')
    } catch {
      // ignore errors — سجّل خروج محلياً على أي حال
    }
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_user')
    setUser(null)
  }

  const checkPermission     = (p)  => hasPermission(user, p)
  const checkAllPermissions = (ps) => hasAllPermissions(user, ps)
  const checkAnyPermission  = (ps) => hasAnyPermission(user, ps)

  return (
    <AdminAuthContext.Provider value={{
      user, loading,
      login, logout,
      hasPermission:     checkPermission,
      hasAllPermissions: checkAllPermissions,
      hasAnyPermission:  checkAnyPermission,
    }}>
      {children}
    </AdminAuthContext.Provider>
  )
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider')
  return ctx
}

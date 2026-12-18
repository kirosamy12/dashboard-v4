import { useState, useEffect, useCallback } from 'react'
import api from '../lib/api'
import { ROLES, ROLE_DEFAULTS } from '../utils/constants'

export const EMPTY_USER = {
  name: '', email: '', phone: '', role: ROLES.ADMIN,
  password: '', brandId: '', permissions: [...ROLE_DEFAULTS.admin], sendInvite: true,
}

export function useUsers() {
  const [users,   setUsers]   = useState([])
  const [total,   setTotal]   = useState(0)
  const [loading, setLoading] = useState(false)
  const [page,    setPage]    = useState(1)
  const [search,  setSearch]  = useState('')

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page, limit: 20 })
      if (search) params.set('search', search)
      const res = await api.get(`/admin/users?${params}`)
      // normalize role to lowercase for permissions util
      setUsers((res.data || []).map(u => ({ ...u, role: u.role?.toLowerCase() })))
      setTotal(res.pagination?.total || 0)
    } catch (err) {
      console.error('useUsers:', err.message)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const saveUser = async (data, id) => {
    const payload = { ...data, role: data.role?.toUpperCase() }
    if (id) {
      await api.put(`/admin/users/${id}`, payload)
    } else {
      await api.post('/admin/users', payload)
    }
    fetchUsers()
  }

  const toggleStatus = async (id, currentStatus) => {
    const status = currentStatus === 'active' ? 'disabled' : 'active'
    await api.patch(`/admin/users/${id}/status`, { status })
    fetchUsers()
  }

  const resetPassword = async (id) => {
    const res = await api.post(`/admin/users/${id}/reset-password`)
    return res.data.tempPassword
  }

  const deleteUser = async (id) => {
    await api.delete(`/admin/users/${id}`)
    fetchUsers()
  }

  return {
    users, total, loading, page, setPage, search, setSearch,
    saveUser, toggleStatus, resetPassword, deleteUser,
    refetch: fetchUsers,
  }
}

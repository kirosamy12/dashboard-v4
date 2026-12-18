import { useState, useEffect, useCallback } from 'react'
import api from '../lib/api'

export const EMPTY_BRAND = {
  name: '', description: '', email: '', phone: '', website: '', status: 'active',
}

export function useBrands() {
  const [brands,  setBrands]  = useState([])
  const [loading, setLoading] = useState(false)

  const fetchBrands = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/brands')
      setBrands(res.data)
    } catch (err) {
      console.error('useBrands:', err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchBrands() }, [fetchBrands])

  const saveBrand = async (data, id) => {
    if (id) {
      await api.put(`/admin/brands/${id}`, data)
    } else {
      await api.post('/admin/brands', data)
    }
    fetchBrands()
  }

  const deleteBrand = async (id) => {
    await api.delete(`/admin/brands/${id}`)
    fetchBrands()
  }

  const toggleStatus = async (id, currentStatus) => {
    const status = currentStatus === 'active' ? 'disabled' : 'active'
    await api.put(`/admin/brands/${id}`, { status })
    fetchBrands()
  }

  const getBrandStats = async (id) => {
    const res = await api.get(`/admin/brands/${id}/stats`)
    return res.data
  }

  const addUser = async (brandId, userId) => {
    await api.post(`/admin/brands/${brandId}/users`, { userId })
    fetchBrands()
  }

  const removeUser = async (brandId, userId) => {
    await api.delete(`/admin/brands/${brandId}/users/${userId}`)
    fetchBrands()
  }

  return {
    brands, loading,
    saveBrand, deleteBrand, toggleStatus,
    getBrandStats, addUser, removeUser,
    refetch: fetchBrands,
  }
}

// للتوافق مع الكود القديم
export const AVAILABLE_USERS = []

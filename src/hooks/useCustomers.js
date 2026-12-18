import { useState, useEffect, useCallback } from 'react'
import api from '../lib/api'
import { apiFetch } from '../lib/api'

export function useCustomers() {
  const [customers, setCustomers] = useState([])
  const [total,     setTotal]     = useState(0)
  const [loading,   setLoading]   = useState(false)
  const [filters,   setFilters]   = useState({
    search: '', status: '', page: 1, limit: 10,
    sort: 'createdAt', dir: 'desc',
  })

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page',  filters.page)
      params.set('limit', filters.limit)
      params.set('sort',  filters.sort)
      params.set('dir',   filters.dir)
      if (filters.search) params.set('search', filters.search)
      if (filters.status) params.set('status', filters.status)

      const res = await api.get(`/admin/customers?${params}`)
      setCustomers(res.data)
      setTotal(res.pagination.total)
    } catch (err) {
      console.error('useCustomers:', err.message)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  const getCustomer = async (id) => {
    const res = await api.get(`/admin/customers/${id}`)
    return res.data
  }

  const getCustomerOrders = async (id, page = 1) => {
    const res = await api.get(`/admin/customers/${id}/orders?page=${page}&limit=10`)
    return res
  }

  const toggleBlock = async (id, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'blocked' : 'active'
    await api.patch(`/admin/customers/${id}/status`, { status: newStatus })
    fetchCustomers()
  }

  const exportExcel = async () => {
    const params = new URLSearchParams()
    if (filters.search) params.set('search', filters.search)
    if (filters.status) params.set('status', filters.status)
    const res = await apiFetch(
      `/api/admin/customers/export?${params}`
    )
    const blob = await res.blob()
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `customers-${Date.now()}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
  }

  // للتوافق مع الكود القديم
  const govOptions = []

  return {
    customers, total, loading, filters, setFilters,
    getCustomer, getCustomerOrders,
    toggleBlock, exportExcel, govOptions,
    refetch: fetchCustomers,
  }
}

export { useCustomers as default }

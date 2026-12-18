import { useState, useEffect, useCallback } from 'react'
import api from '../lib/api'
import { apiFetch } from '../lib/api'

export function useOrders() {
  const [orders,  setOrders]  = useState([])
  const [total,   setTotal]   = useState(0)
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    status: '', search: '', page: 1, limit: 10,
    sort: 'createdAt', dir: 'desc', from: '', to: '',
    paymentMethod: '',
  })

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page',  filters.page)
      params.set('limit', filters.limit)
      params.set('sort',  filters.sort)
      params.set('dir',   filters.dir)
      if (filters.status)        params.set('status',        filters.status)
      if (filters.search)        params.set('search',        filters.search)
      if (filters.from)          params.set('from',          filters.from)
      if (filters.to)            params.set('to',            filters.to)
      if (filters.paymentMethod) params.set('paymentMethod', filters.paymentMethod)

      const res = await api.get(`/admin/orders?${params}`)
      setOrders(res.data)
      setTotal(res.pagination.total)
    } catch (err) {
      console.error('useOrders:', err.message)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const getOrder = async (id) => {
    const res = await api.get(`/admin/orders/${id}`)
    return res.data
  }

  const updateStatus = async (id, status, note = '') => {
    await api.patch(`/admin/orders/${id}/status`, { status, note })
    fetchOrders()
  }

  const updatePayment = async (id, paymentStatus) => {
    await api.patch(`/admin/orders/${id}/payment`, { paymentStatus })
    fetchOrders()
  }

  const addNote = async (id, note) => {
    const res = await api.post(`/admin/orders/${id}/notes`, { note })
    return res.data
  }

  const bulkUpdate = async (ids, status) => {
    await api.patch('/admin/orders/bulk', { ids, status })
    fetchOrders()
  }

  const exportExcel = async () => {
    const params = new URLSearchParams()
    if (filters.status) params.set('status', filters.status)
    if (filters.from)   params.set('from',   filters.from)
    if (filters.to)     params.set('to',     filters.to)
    const res = await apiFetch(
      `/api/admin/orders/export?${params}`
    )
    const blob = await res.blob()
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `orders-${Date.now()}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
  }

  return {
    orders, total, loading, filters, setFilters,
    getOrder, updateStatus, updatePayment, addNote,
    bulkUpdate, exportExcel,
    refetch: fetchOrders,
  }
}

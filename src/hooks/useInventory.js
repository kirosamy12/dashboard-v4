import { useState, useEffect, useCallback } from 'react'
import api from '../lib/api'

export const MOVEMENT_REASONS = {
  RECEIVE: 'استلام بضاعة',
  MANUAL:  'تعديل يدوي',
  LOSS:    'خسارة/تالف',
  RETURN:  'إرجاع من عميل',
  SALE:    'بيع',
}

export function useInventory() {
  const [items,     setItems]     = useState([])
  const [movements, setMovements] = useState([])
  const [total,     setTotal]     = useState(0)
  const [loading,   setLoading]   = useState(false)
  const [filter,    setFilter]    = useState('all')   // all | out | low | ok
  const [page,      setPage]      = useState(1)
  const [search,    setSearch]    = useState('')

  const fetchInventory = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page, limit: 20 })
      if (search) params.set('search', search)
      if (filter !== 'all') params.set('status', filter)

      const res = await api.get(`/admin/inventory?${params}`)
      setItems(res.data)
      setTotal(res.pagination.total)
    } catch (err) {
      console.error('useInventory:', err.message)
    } finally {
      setLoading(false)
    }
  }, [page, filter, search])

  const fetchMovements = useCallback(async () => {
    try {
      const res = await api.get('/admin/inventory/movements?limit=20')
      setMovements(res.data)
    } catch {}
  }, [])

  useEffect(() => { fetchInventory() }, [fetchInventory])
  useEffect(() => { fetchMovements() }, [fetchMovements])

  const updateStock = async (productId, newQty, reason, note) => {
    setLoading(true)
    try {
      await api.patch(`/admin/inventory/${productId}`, {
        quantity: newQty,
        type:     reason || 'MANUAL',
        reason:   note || '',
      })
      await fetchInventory()
      await fetchMovements()
    } finally {
      setLoading(false)
    }
  }

  const getStockStatus = (stock, threshold) => {
    if (stock === 0)          return 'out'
    if (stock <= threshold)   return 'low'
    return 'ok'
  }

  // counts بناءً على الـ items المحملة (approximate)
  const counts = {
    all: total,
    out: items.filter(i => i.status === 'out').length,
    low: items.filter(i => i.status === 'low').length,
    ok:  items.filter(i => i.status === 'ok').length,
  }

  return {
    items, allItems: items, movements, loading,
    total, page, setPage, search, setSearch,
    filter, setFilter,
    updateStock, getStockStatus, counts,
    refetch: fetchInventory,
  }
}

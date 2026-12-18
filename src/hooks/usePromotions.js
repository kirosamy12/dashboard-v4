import { useState, useEffect, useCallback } from 'react'
import api from '../lib/api'

export const COUPON_TYPES = {
  PERCENTAGE:    { label: 'نسبة مئوية %',   icon: '%' },
  FIXED:         { label: 'قيمة ثابتة (جم)', icon: '＄' },
  FREE_SHIPPING: { label: 'شحن مجاني',       icon: '🚚' },
}

export const EMPTY_COUPON = {
  code: '', type: 'PERCENTAGE', value: '', minOrder: '', maxDiscount: '',
  startDate: '', endDate: '', usageLimit: '', usageLimitPerUser: '1',
  appliesTo: 'ALL', status: 'active',
}

export const EMPTY_BANNER = {
  title: '', image: '', link: '', position: 'HERO',
  startDate: '', endDate: '', order: 1, status: 'active',
}

export function usePromotions() {
  const [coupons,  setCoupons]  = useState([])
  const [banners,  setBanners]  = useState([])
  const [couponTotal, setCouponTotal] = useState(0)
  const [loading,  setLoading]  = useState(false)
  const [couponPage, setCouponPage] = useState(1)

  const fetchCoupons = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get(`/admin/coupons?page=${couponPage}&limit=20`)
      setCoupons(res.data)
      setCouponTotal(res.pagination.total)
    } catch (err) {
      console.error('usePromotions coupons:', err.message)
    } finally {
      setLoading(false)
    }
  }, [couponPage])

  const fetchBanners = useCallback(async () => {
    try {
      const res = await api.get('/admin/banners')
      setBanners(res.data)
    } catch (err) {
      console.error('usePromotions banners:', err.message)
    }
  }, [])

  useEffect(() => { fetchCoupons() }, [fetchCoupons])
  useEffect(() => { fetchBanners() }, [fetchBanners])

  // ── Coupons ────────────────────────────────────────────────────────────────

  const saveCoupon = async (data, id) => {
    if (id) {
      await api.put(`/admin/coupons/${id}`, data)
    } else {
      await api.post('/admin/coupons', data)
    }
    fetchCoupons()
  }

  const deleteCoupon = async (id) => {
    await api.delete(`/admin/coupons/${id}`)
    fetchCoupons()
  }

  const toggleCoupon = async (id, currentStatus) => {
    const status = currentStatus === 'active' ? 'inactive' : 'active'
    await api.patch(`/admin/coupons/${id}/status`, { status })
    fetchCoupons()
  }

  const generateCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  }

  // ── Banners ────────────────────────────────────────────────────────────────

  const saveBanner = async (data, id) => {
    if (id) {
      await api.put(`/admin/banners/${id}`, data)
    } else {
      await api.post('/admin/banners', data)
    }
    fetchBanners()
  }

  const deleteBanner = async (id) => {
    await api.delete(`/admin/banners/${id}`)
    fetchBanners()
  }

  const toggleBanner = async (id, currentStatus) => {
    const status = currentStatus === 'active' ? 'disabled' : 'active'
    await api.put(`/admin/banners/${id}`, { status })
    fetchBanners()
  }

  return {
    coupons, banners, couponTotal, couponPage, setCouponPage, loading,
    saveCoupon, deleteCoupon, toggleCoupon, generateCode,
    saveBanner, deleteBanner, toggleBanner,
  }
}

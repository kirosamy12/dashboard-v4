import { useState, useEffect, useCallback } from 'react'
import api from '../lib/api'

export function useProducts() {
  const [products, setProducts] = useState([])
  const [total,    setTotal]    = useState(0)
  const [loading,  setLoading]  = useState(false)
  const [filters,  setFilters]  = useState({
    search: '', categoryId: '', brandId: '', status: '', stock: '',
    page: 1, limit: 12, sort: 'createdAt', dir: 'desc',
  })

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page',  filters.page)
      params.set('limit', filters.limit)
      params.set('sort',  filters.sort)
      params.set('dir',   filters.dir)
      if (filters.search)     params.set('search',     filters.search)
      if (filters.categoryId) params.set('categoryId', filters.categoryId)
      if (filters.brandId)    params.set('brandId',    filters.brandId)
      if (filters.status)     params.set('status',     filters.status)
      if (filters.stock === 'low') params.set('lowStock', 'true')

      const res = await api.get(`/admin/products?${params}`)
      setProducts(res.data)
      setTotal(res.pagination.total)
    } catch (err) {
      console.error('useProducts:', err.message)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const getProduct = async (id) => {
    const res = await api.get(`/admin/products/${id}`)
    return res.data
  }

  const saveProduct = async (data, id) => {
    if (id) {
      await api.put(`/admin/products/${id}`, data)
    } else {
      await api.post('/admin/products', data)
    }
    fetchProducts()
  }

  const deleteProduct = async (id) => {
    await api.delete(`/admin/products/${id}`)
    fetchProducts()
  }

  const updateStatus = async (id, status) => {
    await api.patch(`/admin/products/${id}/status`, { status })
    fetchProducts()
  }

  const duplicateProduct = async (id) => {
    await api.post(`/admin/products/${id}/duplicate`)
    fetchProducts()
  }

  const bulkAction = async (ids, action, value) => {
    await api.patch('/admin/products/bulk', { ids, action, value })
    fetchProducts()
  }

  const validateSlug = async (slug, excludeId) => {
    const params = new URLSearchParams({ slug })
    if (excludeId) params.set('excludeId', excludeId)
    const res = await api.get(`/admin/products/validate-slug?${params}`)
    return res.data
  }

  const uploadImage = async (file, folder = 'products') => {
    const formData = new FormData()
    formData.append('image', file)
    formData.append('folder', folder)
    const token = localStorage.getItem('admin_token')
    const res = await fetch('http://localhost:3000/api/admin/upload/image', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    })
    const data = await res.json()
    if (!data.success) throw new Error(data.error?.message || 'فشل رفع الصورة')
    return data.data  // { url, urlThumb, publicId }
  }

  const addProductImages = async (productId, images) => {
    return api.post(`/admin/products/${productId}/images`, { images })
  }

  return {
    products, total, loading, filters, setFilters,
    getProduct, saveProduct, deleteProduct,
    updateStatus, duplicateProduct, bulkAction,
    validateSlug, uploadImage, addProductImages,
    refetch: fetchProducts,
    // للتوافق مع ProductsList و ProductForm
    categories: [], brands: [],
  }
}

// للـ dropdowns في ProductForm
export function useCategoriesAndBrands() {
  const [categories, setCategories] = useState([])
  const [brands,     setBrands]     = useState([])
  const [loading,    setLoading]    = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/admin/categories'),
      api.get('/admin/brands'),
    ]).then(([catsRes, brandsRes]) => {
      // flatten tree → list
      const flat = []
      ;(catsRes.data || []).forEach(root => {
        flat.push({ id: root.id, name: root.nameAr, parentId: null })
        ;(root.children || []).forEach(child =>
          flat.push({ id: child.id, name: `— ${child.nameAr}`, parentId: root.id })
        )
      })
      setCategories(flat)
      setBrands(brandsRes.data || [])
    }).catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return { categories, brands, loading }
}

// للتوافق مع الكود القديم اللي بيستخدم MOCK_CATEGORIES/MOCK_BRANDS
export const MOCK_CATEGORIES = []
export const MOCK_BRANDS     = []

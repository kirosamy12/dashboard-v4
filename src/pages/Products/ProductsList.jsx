import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import DataTable from '../../components/common/DataTable'
import StatusBadge from '../../components/common/StatusBadge'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useProducts, useCategoriesAndBrands } from '../../hooks/useProducts'
import { useDebounce } from '../../hooks/useDebounce'
import { useToast } from '../../context/ToastContext'
import { formatCurrency } from '../../utils/formatters'
import { PRODUCT_STATUSES } from '../../utils/constants'

const STOCK_STATUSES = [
  { value: '', label: 'كل المخزون' },
  { value: 'out', label: 'نفذ' },
  { value: 'low', label: 'منخفض' },
  { value: 'ok',  label: 'متاح' },
]

function StockBar({ qty, threshold }) {
  const pct = threshold > 0 ? Math.min((qty / (threshold * 3)) * 100, 100) : 100
  const color = qty === 0 ? 'bg-red-500' : qty <= threshold ? 'bg-amber-400' : 'bg-green-500'
  const label = qty === 0 ? 'text-red-600' : qty <= threshold ? 'text-amber-600' : 'text-green-600'
  return (
    <div className="space-y-1">
      <span className={`text-xs font-bold ${label}`}>{qty} قطعة</span>
      <div className="h-1.5 w-20 bg-gray-100 rounded-full overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5 }} className={`h-full rounded-full ${color}`} />
      </div>
    </div>
  )
}

function ProductGridCard({ product, onEdit, onDelete, onDuplicate }) {
  const [showMenu, setShowMenu] = useState(false)
  const statusCfg = PRODUCT_STATUSES[product.status]
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden group"
    >
      {/* Image */}
      <div className="relative aspect-square bg-gray-100 overflow-hidden cursor-pointer" onClick={onEdit}>
        <img src={product.mainImage} alt={product.nameAr} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        <div className="absolute top-2 right-2 flex flex-col gap-1">
          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full" style={{ color: statusCfg?.color, backgroundColor: statusCfg?.bg }}>
            {statusCfg?.label}
          </span>
        </div>
        <div className="absolute top-2 left-2">
          <div className="relative">
            <button onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu) }}
              className="w-7 h-7 bg-white/85 backdrop-blur-sm rounded-lg flex items-center justify-center text-gray-500 hover:bg-white transition-colors">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"/>
              </svg>
            </button>
            <AnimatePresence>
              {showMenu && (
                <motion.div initial={{ opacity: 0, scale: 0.9, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }}
                  className="absolute left-0 top-full mt-1 w-28 bg-white rounded-xl shadow-lg border border-gray-100 z-20 overflow-hidden"
                  onClick={e => e.stopPropagation()}>
                  <button onClick={() => { onEdit(); setShowMenu(false) }} className="w-full text-right px-3 py-2 text-xs hover:bg-gray-50 text-neutral-700">تعديل</button>
                  <button onClick={() => { onDuplicate(); setShowMenu(false) }} className="w-full text-right px-3 py-2 text-xs hover:bg-gray-50 text-neutral-700">تكرار</button>
                  <button onClick={() => { onDelete(); setShowMenu(false) }} className="w-full text-right px-3 py-2 text-xs hover:bg-red-50 text-red-500">حذف</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="p-3 space-y-1.5">
        <p className="text-[10px] text-gray-400">{product.categoryName}</p>
        <p className="text-xs font-bold text-neutral-900 leading-tight truncate">{product.nameAr}</p>
        <p className="text-[10px] font-mono text-gray-400">{product.sku}</p>
        <div className="flex items-center justify-between pt-1">
          <StockBar qty={product.stock} threshold={product.stockThreshold} />
          <div className="text-right">
            {product.oldPrice && <p className="text-[10px] text-gray-400 line-through">{formatCurrency(product.oldPrice)}</p>}
            <p className="text-sm font-black text-neutral-900">{formatCurrency(product.price)}</p>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default function ProductsList() {
  const navigate   = useNavigate()
  const toast      = useToast()
  const { products, total, loading, filters, setFilters, deleteProduct, bulkAction } = useProducts()
  const { categories, brands } = useCategoriesAndBrands()

  const [viewMode,    setViewMode]    = useState('grid') // grid | list
  const [search,      setSearch]      = useState('')
  const [confirmDel,  setConfirmDel]  = useState(null)
  const [deleting,    setDeleting]    = useState(false)
  const debouncedSearch = useDebounce(search, 400)

  useEffect(() => {
    setFilters(f => ({ ...f, search: debouncedSearch, page: 1 }))
  }, [debouncedSearch])

  const handleDelete = async (id) => {
    setDeleting(true)
    await deleteProduct(id)
    toast.success('تم حذف المنتج')
    setConfirmDel(null)
    setDeleting(false)
  }

  const handleBulkDelete = async (ids) => {
    setDeleting(true)
    await bulkAction(ids, 'delete')
    toast.success(`تم حذف ${ids.length} منتج`)
    setConfirmDel(null)
    setDeleting(false)
  }

  // ── List columns ───────────────────────────────────────────────────────────
  const columns = [
    { key: 'mainImage', label: '', width: '52px',
      render: (_, row) => <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 shrink-0"><img src={row.mainImage} alt="" className="w-full h-full object-cover" /></div> },
    { key: 'nameAr', label: 'المنتج', sortable: true,
      render: (_, row) => <div className="text-right"><p className="text-xs font-bold text-neutral-900">{row.nameAr}</p><p className="text-[10px] text-gray-400 font-mono">{row.sku}</p></div> },
    { key: 'categoryName', label: 'الفئة',
      render: v => <span className="text-xs text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">{v}</span> },
    { key: 'price', label: 'السعر', sortable: true,
      render: (v, row) => <div className="text-right"><p className="text-xs font-black text-neutral-900">{formatCurrency(v)}</p>{row.oldPrice && <p className="text-[10px] text-gray-400 line-through">{formatCurrency(row.oldPrice)}</p>}</div> },
    { key: 'stock', label: 'المخزون',
      render: (v, row) => <StockBar qty={v} threshold={row.stockThreshold} /> },
    { key: 'status', label: 'الحالة', sortable: true,
      render: v => <StatusBadge status={v} /> },
  ]

  const rowActions = (row) => [
    { label: 'تعديل', icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>,
      onClick: () => navigate(`/products/${row.id}`) },
    { label: 'تكرار', icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>,
      onClick: () => toast.info('تم نسخ المنتج') },
    { label: 'حذف', icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>,
      variant: 'danger', onClick: () => setConfirmDel({ id: row.id, name: row.nameAr }) },
  ]

  const bulkActions = [
    { label: 'نشر المحدد', action: async (ids) => { await bulkAction(ids, 'status', 'active'); toast.success('تم نشر المنتجات') } },
    { label: 'إخفاء المحدد', action: async (ids) => { await bulkAction(ids, 'status', 'hidden'); toast.warning('تم إخفاء المنتجات') } },
    { label: 'حذف المحدد', variant: 'danger', action: (ids) => setConfirmDel({ ids, bulk: true }) },
  ]

  // ── Filters slot ───────────────────────────────────────────────────────────
  const filtersSlot = (
    <>
      <select value={filters.categoryId} onChange={e => setFilters(f => ({ ...f, categoryId: e.target.value, page: 1 }))}
        dir="rtl" className="text-xs border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white text-neutral-700">
        <option value="">كل الفئات</option>
        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}
        dir="rtl" className="text-xs border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white text-neutral-700">
        <option value="">كل الحالات</option>
        {Object.entries(PRODUCT_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
      </select>
      <select value={filters.stock} onChange={e => setFilters(f => ({ ...f, stock: e.target.value, page: 1 }))}
        dir="rtl" className="text-xs border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white text-neutral-700">
        {STOCK_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
      </select>
      {(filters.categoryId || filters.status || filters.stock) && (
        <button onClick={() => setFilters(f => ({ ...f, categoryId: '', status: '', stock: '', page: 1 }))}
          className="text-xs text-gray-400 hover:text-neutral-900 font-semibold flex items-center gap-1 transition-colors">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
          مسح
        </button>
      )}
    </>
  )

  return (
    <div className="space-y-5">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          {/* View toggle */}
          <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-0.5">
            {[{ mode: 'grid', icon: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z' },
              { mode: 'list', icon: 'M4 6h16M4 12h16M4 18h16' }].map(({ mode, icon }) => (
              <button key={mode} onClick={() => setViewMode(mode)}
                className={`w-8 h-7 rounded-lg flex items-center justify-center transition-colors ${viewMode === mode ? 'bg-white shadow-sm text-neutral-900' : 'text-gray-400 hover:text-gray-600'}`}>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d={icon} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
              </button>
            ))}
          </div>
          <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-lg font-semibold">{total} منتج</span>
        </div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-black text-neutral-900">المنتجات</h1>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/products/new')}
            className="inline-flex items-center gap-2 bg-[#18191d] text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-black transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
            إضافة منتج
          </motion.button>
        </div>
      </motion.div>

      {/* Content */}
      {viewMode === 'grid' ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          {/* Toolbar */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3 mb-4 flex flex-wrap items-center gap-3">
            <div className="relative">
              <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
              <input type="text" dir="rtl" placeholder="بحث بالاسم أو SKU..."
                onChange={e => setSearch(e.target.value)}
                className="pr-9 pl-3 py-2 text-xs border border-gray-200 rounded-xl w-52 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all" />
            </div>
            {filtersSlot}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-pulse">
                  <div className="aspect-square bg-gray-100" />
                  <div className="p-3 space-y-2">
                    <div className="h-2.5 bg-gray-100 rounded w-3/4" />
                    <div className="h-2 bg-gray-100 rounded w-1/2" />
                    <div className="h-3 bg-gray-100 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center justify-center py-20 gap-4 text-center">
              <span className="text-5xl">📦</span>
              <div><p className="text-sm font-bold text-neutral-700">لا توجد منتجات</p><p className="text-xs text-gray-400 mt-1">أضف منتجك الأول</p></div>
              <button onClick={() => navigate('/products/new')} className="bg-[#18191d] text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-black">+ إضافة منتج</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
              {products.map(p => (
                <ProductGridCard key={p.id} product={p}
                  onEdit={() => navigate(`/products/${p.id}`)}
                  onDelete={() => setConfirmDel({ id: p.id, name: p.nameAr })}
                  onDuplicate={() => toast.info('تم نسخ المنتج')} />
              ))}
            </div>
          )}

          {/* Grid pagination */}
          {total > filters.limit && (
            <div className="flex items-center justify-center gap-2 pt-6">
              {Array.from({ length: Math.ceil(total / filters.limit) }, (_, i) => i + 1).map(p => (
                <motion.button key={p} onClick={() => setFilters(f => ({ ...f, page: p }))}
                  whileTap={{ scale: 0.9 }}
                  animate={p === filters.page ? { backgroundColor: '#18191d', color: '#fff' } : { backgroundColor: '#fff', color: '#6b7280' }}
                  className="w-8 h-8 rounded-lg text-xs font-bold border border-gray-200">
                  {p}
                </motion.button>
              ))}
            </div>
          )}
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <DataTable columns={columns} data={products} loading={loading}
            selectable bulkActions={bulkActions} rowActions={rowActions}
            onSearch={setSearch} searchPlaceholder="بحث بالاسم أو SKU..."
            filters={filtersSlot}
            emptyTitle="لا توجد منتجات" emptyMessage="أضف منتجك الأول"
            onRowClick={row => navigate(`/products/${row.id}`)}
            sort={{ key: filters.sort, dir: filters.dir }}
            onSort={({ key, dir }) => setFilters(f => ({ ...f, sort: key, dir, page: 1 }))}
            pagination={{ page: filters.page, total, limit: filters.limit,
              onChange: p => setFilters(f => ({ ...f, page: p })),
              onLimitChange: l => setFilters(f => ({ ...f, limit: l, page: 1 })) }}
          />
        </motion.div>
      )}

      {/* Delete confirm */}
      <ConfirmModal
        open={!!confirmDel}
        title={confirmDel?.bulk ? `حذف ${confirmDel?.ids?.length} منتج` : `حذف "${confirmDel?.name}"`}
        message="هذا الإجراء لا يمكن التراجع عنه."
        confirmLabel="حذف" variant="danger" loading={deleting}
        onConfirm={() => confirmDel?.bulk ? handleBulkDelete(confirmDel.ids) : handleDelete(confirmDel.id)}
        onCancel={() => setConfirmDel(null)}
      />
    </div>
  )
}

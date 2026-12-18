import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import DataTable from '../../components/common/DataTable'
import StatusBadge from '../../components/common/StatusBadge'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useOrders } from '../../hooks/useOrders'
import { useDebounce } from '../../hooks/useDebounce'
import { useToast } from '../../context/ToastContext'
import { formatCurrency, formatDateTime } from '../../utils/formatters'
import { ORDER_STATUSES, PAYMENT_METHODS, canTransitionOrder } from '../../utils/constants'

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'كل الحالات' },
  ...Object.entries(ORDER_STATUSES).map(([k, v]) => ({ value: k, label: v.label })),
]

export default function OrdersList() {
  const navigate   = useNavigate()
  const toast      = useToast()
  const { orders, total, loading, filters, setFilters, updateStatus, bulkUpdate, exportExcel } = useOrders()

  const [search,      setSearch]      = useState('')
  const [confirmBulk, setConfirmBulk] = useState(null)
  const debouncedSearch = useDebounce(search, 400)

  useEffect(() => {
    setFilters(f => ({ ...f, search: debouncedSearch, page: 1 }))
  }, [debouncedSearch])

  // ── Columns ──────────────────────────────────────────────────────────────

  const columns = [
    {
      key: 'orderNumber', label: 'رقم الطلب', sortable: true,
      render: (_, row) => (
        <span className="text-xs font-mono font-bold text-blue-600">{row.orderNumber}</span>
      ),
    },
    {
      key: 'customer', label: 'العميل',
      render: (_, row) => (
        <div className="text-right">
          <p className="text-xs font-bold text-neutral-800">{row.customer.name}</p>
          <p className="text-[11px] text-gray-400 font-mono">{row.customer.phone}</p>
        </div>
      ),
    },
    {
      key: 'items', label: 'المنتجات',
      render: (_, row) => (
        <div className="text-right">
          <p className="text-xs text-neutral-700">{row.items[0]?.productName}</p>
          {row.items.length > 1 && <p className="text-[11px] text-gray-400">+{row.items.length - 1} منتجات</p>}
        </div>
      ),
    },
    {
      key: 'total', label: 'المبلغ', sortable: true,
      render: (val) => <span className="text-xs font-black text-neutral-900">{formatCurrency(val)}</span>,
    },
    {
      key: 'paymentMethod', label: 'الدفع',
      render: (val) => <span className="text-[11px] text-gray-500">{PAYMENT_METHODS[val] || val}</span>,
    },
    {
      key: 'status', label: 'الحالة', sortable: true,
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'createdAt', label: 'التاريخ', sortable: true,
      render: (val) => <span className="text-[11px] text-gray-500 whitespace-nowrap">{formatDateTime(val)}</span>,
    },
  ]

  // ── Row actions ───────────────────────────────────────────────────────────

  const rowActions = (row) => [
    {
      label: 'عرض التفاصيل',
      icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>,
      onClick: () => navigate(`/orders/${row.id}`),
    },
    ...(canTransitionOrder(row.status?.toLowerCase(), 'confirmed') ? [{
      label: 'تأكيد الطلب',
      icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>,
      onClick: async () => {
        await updateStatus(row.id, 'CONFIRMED')
        toast.success('تم تأكيد الطلب')
      },
    }] : []),
    ...(canTransitionOrder(row.status?.toLowerCase(), 'cancelled') ? [{
      label: 'إلغاء',
      icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>,
      variant: 'danger',
      onClick: async () => {
        await updateStatus(row.id, 'CANCELLED')
        toast.warning('تم إلغاء الطلب')
      },
    }] : []),
  ]

  // ── Bulk Actions ──────────────────────────────────────────────────────────

  const bulkActions = [
    {
      label: 'تأكيد المحدد',
      action: async (ids) => {
        setConfirmBulk({ ids, status: 'confirmed', label: 'تأكيد' })
      },
    },
    {
      label: 'إلغاء المحدد',
      variant: 'danger',
      action: (ids) => {
        setConfirmBulk({ ids, status: 'cancelled', label: 'إلغاء' })
      },
    },
  ]

  const handleBulkConfirm = async () => {
    if (!confirmBulk) return
    await bulkUpdate(confirmBulk.ids, (confirmBulk.status || '').toUpperCase())
    toast.success(`تم تحديث ${confirmBulk.ids.length} طلب`)
    setConfirmBulk(null)
  }

  // ── Filters bar ───────────────────────────────────────────────────────────

  const filtersSlot = (
    <>
      {/* Status */}
      <select
        value={filters.status}
        onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}
        className="text-xs border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white text-neutral-700"
        dir="rtl"
      >
        {STATUS_FILTER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>

      {/* Date from */}
      <input type="date" value={filters.from}
        onChange={e => setFilters(f => ({ ...f, from: e.target.value, page: 1 }))}
        className="text-xs border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-900"
      />
      <input type="date" value={filters.to}
        onChange={e => setFilters(f => ({ ...f, to: e.target.value, page: 1 }))}
        className="text-xs border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-900"
      />

      {/* Reset */}
      {(filters.status || filters.from || filters.to) && (
        <button
          onClick={() => setFilters(f => ({ ...f, status: '', from: '', to: '', page: 1 }))}
          className="text-xs text-gray-400 hover:text-neutral-900 font-semibold flex items-center gap-1 transition-colors"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
          مسح
        </button>
      )}
    </>
  )

  // ── Status summary chips ──────────────────────────────────────────────────

  const statusChips = Object.entries(ORDER_STATUSES).slice(0, 4)

  return (
    <div className="space-y-5">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Export btn */}
          <button onClick={exportExcel}
            className="inline-flex items-center gap-1.5 text-xs font-semibold border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50 transition-colors text-gray-600">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
            تصدير Excel
          </button>
          <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-lg font-semibold">{total} طلب</span>
        </div>
        <h1 className="text-2xl font-black text-neutral-900">الطلبات</h1>
      </motion.div>

      {/* Status chips */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => setFilters(f => ({ ...f, status: '', page: 1 }))}
          className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-colors ${!filters.status ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-white text-gray-500 border-gray-200 hover:border-neutral-400'}`}
        >
          الكل ({total})
        </button>
        {statusChips.map(([key, cfg]) => (
          <button key={key}
            onClick={() => setFilters(f => ({ ...f, status: key, page: 1 }))}
            style={filters.status === key ? { backgroundColor: cfg.bg, color: cfg.color, borderColor: cfg.color + '44' } : {}}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-colors ${filters.status === key ? '' : 'bg-white text-gray-500 border-gray-200 hover:border-neutral-400'}`}
          >
            {cfg.label}
          </button>
        ))}
      </motion.div>

      {/* Table */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <DataTable
          columns={columns}
          data={orders}
          loading={loading}
          selectable
          bulkActions={bulkActions}
          rowActions={rowActions}
          onSearch={setSearch}
          searchPlaceholder="بحث برقم الطلب / الاسم / الهاتف..."
          filters={filtersSlot}
          emptyTitle="لا توجد طلبات"
          emptyMessage="لم يتم إنشاء أي طلبات بعد أو لا توجد نتائج للفلاتر المحددة"
          onRowClick={(row) => navigate(`/orders/${row.id}`)}
          sort={{ key: filters.sort, dir: filters.dir }}
          onSort={({ key, dir }) => setFilters(f => ({ ...f, sort: key, dir, page: 1 }))}
          pagination={{
            page: filters.page,
            total,
            limit: filters.limit,
            onChange: (p) => setFilters(f => ({ ...f, page: p })),
            onLimitChange: (l) => setFilters(f => ({ ...f, limit: l, page: 1 })),
          }}
        />
      </motion.div>

      {/* Bulk confirm modal */}
      <ConfirmModal
        open={!!confirmBulk}
        title={`${confirmBulk?.label} الطلبات المحددة`}
        message={`سيتم ${confirmBulk?.label} ${confirmBulk?.ids?.length} طلب. هل أنت متأكد؟`}
        confirmLabel="تأكيد"
        variant={confirmBulk?.status === 'cancelled' ? 'danger' : 'info'}
        onConfirm={handleBulkConfirm}
        onCancel={() => setConfirmBulk(null)}
      />
    </div>
  )
}

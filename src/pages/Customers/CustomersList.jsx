import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import DataTable from '../../components/common/DataTable'
import StatusBadge from '../../components/common/StatusBadge'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useCustomers } from '../../hooks/useCustomers'
import { useDebounce } from '../../hooks/useDebounce'
import { useToast } from '../../context/ToastContext'
import { formatCurrency, formatRelative, formatDate } from '../../utils/formatters'

function Avatar({ name, size = 8 }) {
  const initials = name ? name.split(' ').map(w => w[0]).slice(0, 2).join('') : '?'
  const colors   = ['#18191d','#3b82f6','#8b5cf6','#16a34a','#ea580c','#dc2626']
  const bg       = colors[name?.charCodeAt(0) % colors.length] || '#18191d'
  return (
    <div className={`w-${size} h-${size} rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0`}
      style={{ backgroundColor: bg }}>
      {initials}
    </div>
  )
}

export default function CustomersList() {
  const navigate   = useNavigate()
  const toast      = useToast()
  const { customers, total, loading, filters, setFilters, toggleBlock, exportExcel } = useCustomers()

  const [search,     setSearch]     = useState('')
  const [confirmAct, setConfirmAct] = useState(null) // { id, name, action: 'block'|'unblock' }
  const [acting,     setActing]     = useState(false)
  const debouncedSearch = useDebounce(search, 400)

  useEffect(() => {
    setFilters(f => ({ ...f, search: debouncedSearch, page: 1 }))
  }, [debouncedSearch])

  const handleToggleBlock = async () => {
    setActing(true)
    try {
      await toggleBlock(confirmAct.id, confirmAct.status)
      toast.success(confirmAct.action === 'block' ? 'تم حظر العميل' : 'تم إلغاء الحظر')
    } catch (e) {
      toast.error(e.message || 'فشلت العملية')
    } finally {
      setConfirmAct(null)
      setActing(false)
    }
  }

  // ── Columns ───────────────────────────────────────────────────────────────
  const columns = [
    {
      key: 'name', label: 'العميل', sortable: true,
      render: (_, row) => (
        <div className="flex items-center gap-3 justify-end">
          <div className="text-right">
            <p className="text-xs font-bold text-neutral-900">{row.name}</p>
            <p className="text-[11px] text-gray-400">{row.email}</p>
          </div>
          <Avatar name={row.name} size={8} />
        </div>
      ),
    },
    {
      key: 'phone', label: 'الهاتف',
      render: v => <span className="text-xs font-mono text-gray-600">{v}</span>,
    },
    {
      key: 'orderCount', label: 'الطلبات', sortable: true,
      render: v => (
        <span className="text-xs font-bold text-neutral-900 bg-gray-100 px-2.5 py-1 rounded-full">{v}</span>
      ),
    },
    {
      key: 'totalSpent', label: 'الإجمالي', sortable: true,
      render: v => <span className="text-xs font-black text-neutral-900">{formatCurrency(v)}</span>,
    },
    {
      key: 'lastOrderAt', label: 'آخر طلب', sortable: true,
      render: v => <span className="text-[11px] text-gray-500">{formatRelative(v)}</span>,
    },
    {
      key: 'status', label: 'الحالة', sortable: true,
      render: v => <StatusBadge status={v} />,
    },
    {
      key: 'createdAt', label: 'تاريخ التسجيل', sortable: true,
      render: v => <span className="text-[11px] text-gray-500">{formatDate(v)}</span>,
    },
  ]

  const rowActions = (row) => [
    {
      label: 'عرض الملف',
      icon: <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>,
      onClick: () => navigate(`/customers/${row.id}`),
    },
    {
      label: row.status === 'blocked' ? 'إلغاء الحظر' : 'حظر',
      icon: row.status === 'blocked'
        ? <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
        : <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>,
      variant: row.status === 'blocked' ? 'default' : 'danger',
      onClick: () => setConfirmAct({ id: row.id, name: row.name, status: row.status, action: row.status === 'blocked' ? 'unblock' : 'block' }),
    },
  ]

  const bulkActions = [
    {
      label: 'تصدير المحدد',
      action: (ids) => toast.info(`تم تصدير ${ids.length} عميل`),
    },
    {
      label: 'حظر المحدد',
      variant: 'danger',
      action: async (ids) => {
        for (const id of ids) {
          const row = customers.find(c => c.id === id)
          if (row) await toggleBlock(id, row.status)
        }
        toast.warning(`تم حظر ${ids.length} عميل`)
      },
    },
  ]

  // ── Filters slot ──────────────────────────────────────────────────────────
  const filtersSlot = (
    <>
      <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}
        dir="rtl" className="text-xs border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white text-neutral-700">
        <option value="">كل الحالات</option>
        <option value="active">نشط</option>
        <option value="blocked">محظور</option>
      </select>

      {filters.status && (
        <button onClick={() => setFilters(f => ({ ...f, status: '', page: 1 }))}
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
          <button onClick={exportExcel}
            className="inline-flex items-center gap-1.5 text-xs font-semibold border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50 transition-colors text-gray-600">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
            تصدير Excel
          </button>
          <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-lg font-semibold">{total} عميل</span>
        </div>
        <h1 className="text-2xl font-black text-neutral-900">العملاء</h1>
      </motion.div>

      {/* Summary cards */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'إجمالي العملاء',    value: '28',       icon: '👥', color: 'bg-blue-50 text-blue-600' },
          { label: 'عملاء نشطون',       value: '25',       icon: '✅', color: 'bg-green-50 text-green-600' },
          { label: 'محظورون',           value: '3',        icon: '🚫', color: 'bg-red-50 text-red-600' },
          { label: 'متوسط قيمة الطلب', value: '2,840 جم', icon: '💰', color: 'bg-amber-50 text-amber-600' },
        ].map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.07 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
            <span className={`text-2xl w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>{s.icon}</span>
            <div className="text-right">
              <p className="text-xs text-gray-400">{s.label}</p>
              <p className="text-base font-black text-neutral-900">{s.value}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Table */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <DataTable
          columns={columns}
          data={customers}
          loading={loading}
          selectable
          bulkActions={bulkActions}
          rowActions={rowActions}
          onSearch={setSearch}
          searchPlaceholder="بحث بالاسم / الهاتف / الإيميل..."
          filters={filtersSlot}
          emptyTitle="لا يوجد عملاء"
          emptyMessage="لم يسجل أي عملاء بعد"
          onRowClick={row => navigate(`/customers/${row.id}`)}
          sort={{ key: filters.sort, dir: filters.dir }}
          onSort={({ key, dir }) => setFilters(f => ({ ...f, sort: key, dir, page: 1 }))}
          pagination={{
            page: filters.page, total, limit: filters.limit,
            onChange: p => setFilters(f => ({ ...f, page: p })),
            onLimitChange: l => setFilters(f => ({ ...f, limit: l, page: 1 })),
          }}
        />
      </motion.div>

      {/* Confirm block modal */}
      <ConfirmModal
        open={!!confirmAct}
        title={confirmAct?.action === 'block' ? `حظر "${confirmAct?.name}"` : `إلغاء حظر "${confirmAct?.name}"`}
        message={confirmAct?.action === 'block'
          ? 'لن يتمكن العميل من تسجيل الدخول أو الشراء.'
          : 'سيتمكن العميل من الوصول للمتجر مرة أخرى.'}
        confirmLabel={confirmAct?.action === 'block' ? 'حظر' : 'إلغاء الحظر'}
        variant={confirmAct?.action === 'block' ? 'danger' : 'info'}
        loading={acting}
        onConfirm={handleToggleBlock}
        onCancel={() => setConfirmAct(null)}
      />
    </div>
  )
}

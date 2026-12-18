import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import StatusBadge from '../../components/common/StatusBadge'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useCustomers } from '../../hooks/useCustomers'
import { useToast } from '../../context/ToastContext'
import { formatCurrency, formatDate, formatRelative, formatPhone } from '../../utils/formatters'
import { ORDER_STATUSES } from '../../utils/constants'

function Avatar({ name, size = 16 }) {
  const initials = name ? name.split(' ').map(w => w[0]).slice(0, 2).join('') : '?'
  const colors   = ['#18191d','#3b82f6','#8b5cf6','#16a34a','#ea580c']
  const bg       = colors[name?.charCodeAt(0) % colors.length] || '#18191d'
  return (
    <div className={`w-${size} h-${size} rounded-full flex items-center justify-center text-white font-black text-xl shrink-0`}
      style={{ backgroundColor: bg }}>
      {initials}
    </div>
  )
}

function KpiCard({ label, value, sub, icon, color = 'blue' }) {
  const colorMap = {
    blue:   'bg-blue-50 text-blue-600',
    green:  'bg-green-50 text-green-600',
    amber:  'bg-amber-50 text-amber-600',
    purple: 'bg-purple-50 text-purple-600',
  }
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${colorMap[color]}`}>{icon}</div>
      <div className="text-right">
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-base font-black text-neutral-900">{value}</p>
        {sub && <p className="text-[10px] text-gray-400">{sub}</p>}
      </div>
    </motion.div>
  )
}

export default function CustomerDetail() {
  const { id }     = useParams()
  const navigate   = useNavigate()
  const toast      = useToast()
  const { getCustomer, toggleBlock } = useCustomers()

  const [customer,     setCustomer]     = useState(null)
  const [loading,      setLoading]      = useState(true)
  const [confirmAct,   setConfirmAct]   = useState(false)
  const [acting,       setActing]       = useState(false)
  const [editMode,     setEditMode]     = useState(false)
  const [editForm,     setEditForm]     = useState({})

  // جلب العميل + طلباته بشكل async
  useEffect(() => {
    setLoading(true)
    getCustomer(id)
      .then(c => {
        setCustomer(c)
        setEditForm({ name: c?.name || '', phone: c?.phone || '', email: c?.email || '' })
      })
      .catch(() => setCustomer(null))
      .finally(() => setLoading(false))
  }, [id]) // eslint-disable-line

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
        <div className="w-10 h-10 border-2 border-gray-200 border-t-neutral-900 rounded-full animate-spin" />
        <p className="text-sm text-gray-400">جاري تحميل بيانات العميل...</p>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
        <p className="text-5xl">🔍</p>
        <p className="text-sm font-black text-neutral-700">العميل غير موجود</p>
        <button onClick={() => navigate('/customers')}
          className="bg-[#18191d] text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-black transition-colors">
          العودة للعملاء
        </button>
      </div>
    )
  }

  const handleToggleBlock = async () => {
    setActing(true)
    try {
      await toggleBlock(id, customer.status)
      setCustomer(prev => ({ ...prev, status: prev.status === 'blocked' ? 'active' : 'blocked' }))
      toast.success(customer.status === 'blocked' ? 'تم إلغاء الحظر' : 'تم حظر العميل')
    } catch (e) {
      toast.error(e.message || 'فشلت العملية')
    } finally {
      setConfirmAct(false)
      setActing(false)
    }
  }

  const handleSaveEdit = () => {
    setCustomer(prev => ({ ...prev, ...editForm }))
    setEditMode(false)
    toast.success('تم تحديث بيانات العميل')
  }

  const isBlocked = customer.status === 'blocked'

  return (
    <div className="space-y-6 max-w-5xl">

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => setConfirmAct(true)}
            className={`text-xs font-bold px-4 py-2 rounded-xl border transition-colors ${isBlocked ? 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100' : 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'}`}>
            {isBlocked ? '✓ إلغاء الحظر' : '🚫 حظر العميل'}
          </motion.button>
          <button onClick={() => navigate('/customers')}
            className="text-xs text-gray-500 hover:text-neutral-900 font-semibold flex items-center gap-1 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
            العودة
          </button>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="flex items-center gap-2 justify-end">
              <StatusBadge status={customer.status} />
              <h1 className="text-2xl font-black text-neutral-900">{customer.name}</h1>
            </div>
            <p className="text-xs text-gray-400 mt-1">عميل منذ {formatDate(customer.createdAt)}</p>
          </div>
          <Avatar name={customer.name} size={14} />
        </div>
      </motion.div>

      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="إجمالي الإنفاق"    value={formatCurrency(customer.totalSpent || 0)}                               icon="💰" color="green"  />
        <KpiCard label="عدد الطلبات"       value={String(customer.orderCount || customer._count?.orders || 0)}            icon="📦" color="blue"   />
        <KpiCard label="متوسط قيمة الطلب" value={customer.avgOrderValue ? formatCurrency(customer.avgOrderValue) : '—'} icon="📊" color="amber"  />
        <KpiCard label="آخر طلب"           value={customer.lastOrderAt ? formatRelative(customer.lastOrderAt) : '—'}     icon="🕒" color="purple" />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Left: Info + Edit */}
        <div className="space-y-5">

          {/* Basic info card */}
          <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <button onClick={() => setEditMode(!editMode)}
                className="text-xs text-blue-500 hover:text-blue-700 font-semibold transition-colors flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                {editMode ? 'إلغاء' : 'تعديل'}
              </button>
              <h3 className="text-sm font-black text-neutral-900">البيانات الشخصية</h3>
            </div>

            <AnimatePresence mode="wait">
              {editMode ? (
                <motion.div key="edit" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="space-y-3">
                  {[
                    { key: 'name',  label: 'الاسم',   placeholder: 'الاسم كاملاً', dir: 'rtl'  },
                    { key: 'phone', label: 'الهاتف',  placeholder: '01xxxxxxxxx',  dir: 'ltr'  },
                    { key: 'email', label: 'الإيميل', placeholder: 'email@example.com', dir: 'ltr' },
                  ].map(field => (
                    <div key={field.key}>
                      <label className="block text-[11px] font-bold text-neutral-700 text-right mb-1">{field.label}</label>
                      <input value={editForm[field.key]} dir={field.dir} placeholder={field.placeholder}
                        onChange={e => setEditForm(f => ({ ...f, [field.key]: e.target.value }))}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white" />
                    </div>
                  ))}
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={handleSaveEdit}
                    className="w-full h-10 bg-[#18191d] text-white rounded-xl text-xs font-bold hover:bg-black transition-colors">
                    حفظ التعديلات
                  </motion.button>
                </motion.div>
              ) : (
                <motion.div key="view" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="space-y-3 text-right">
                  {[
                    ['الاسم',    customer.name],
                    ['الهاتف',   formatPhone(customer.phone)],
                    ['الإيميل',  customer.email],
                    ['المحافظة', customer.gov],
                    ['التسجيل', formatDate(customer.createdAt)],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-2 py-1.5 border-b border-gray-50 last:border-0">
                      <span className="text-xs font-semibold text-neutral-700">{v}</span>
                      <span className="text-[11px] text-gray-400">{k}</span>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Addresses */}
          <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-black text-neutral-900 text-right mb-3">العناوين المحفوظة</h3>
            <div className="space-y-3">
              {customer.addresses?.map((addr, i) => (
                <div key={i} className="bg-gray-50 rounded-xl p-3 text-right space-y-1">
                  <p className="text-xs font-bold text-neutral-900">{addr.label}</p>
                  <p className="text-[11px] text-gray-500">{addr.address}</p>
                  <p className="text-[11px] font-mono text-gray-400">{formatPhone(addr.phone)}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Right: Orders history */}
        <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
          className="xl:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400 bg-gray-100 px-2.5 py-1 rounded-lg">{customer.orders?.length} طلب</span>
            <h3 className="text-sm font-black text-neutral-900">سجل الطلبات</h3>
          </div>
          <table className="w-full text-right">
            <thead>
              <tr className="border-b border-gray-50 bg-gray-50/60">
                {['التاريخ', 'المبلغ', 'الحالة', 'رقم الطلب'].map(h => (
                  <th key={h} className="px-5 py-2.5 text-[10px] font-bold text-gray-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {customer.orders?.map((order, i) => (
                <motion.tr key={order.id}
                  initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="hover:bg-gray-50/60 transition-colors cursor-pointer"
                  onClick={() => navigate(`/orders/${order.id}`)}>
                  <td className="px-5 py-3 text-[11px] text-gray-500 whitespace-nowrap">{formatRelative(order.createdAt || order.date)}</td>
                  <td className="px-5 py-3 text-xs font-black text-neutral-900">{formatCurrency(order.total)}</td>
                  <td className="px-5 py-3"><StatusBadge status={order.status} size="xs" /></td>
                  <td className="px-5 py-3 text-[11px] font-mono text-blue-500 hover:text-blue-700">{order.orderNumber || `#${order.id}`}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </div>

      {/* Block/Unblock confirm */}
      <ConfirmModal
        open={confirmAct}
        title={isBlocked ? `إلغاء حظر "${customer.name}"` : `حظر "${customer.name}"`}
        message={isBlocked ? 'سيتمكن العميل من الوصول للمتجر مرة أخرى.' : 'لن يتمكن العميل من تسجيل الدخول أو الشراء.'}
        confirmLabel={isBlocked ? 'إلغاء الحظر' : 'حظر'}
        variant={isBlocked ? 'info' : 'danger'}
        loading={acting}
        onConfirm={handleToggleBlock}
        onCancel={() => setConfirmAct(false)}
      />
    </div>
  )
}

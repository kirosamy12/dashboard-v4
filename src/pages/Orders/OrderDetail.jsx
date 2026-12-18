import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import StatusBadge from '../../components/common/StatusBadge'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useOrders } from '../../hooks/useOrders'
import { useToast } from '../../context/ToastContext'
import { formatCurrency, formatDateTime, formatPhone } from '../../utils/formatters'
import { ORDER_STATUSES, PAYMENT_METHODS, VALID_ORDER_TRANSITIONS, canTransitionOrder } from '../../utils/constants'

export default function OrderDetail() {
  const { id }     = useParams()
  const navigate   = useNavigate()
  const toast      = useToast()
  const { getOrder, updateStatus, addNote } = useOrders()

  const [order,       setOrder]       = useState(null)
  const [loadingOrder,setLoadingOrder]= useState(true)
  const [updating,    setUpdating]    = useState(false)
  const [noteInput,   setNoteInput]   = useState('')
  const [confirmAction, setConfirm]   = useState(null)
  const [addingNote,  setAddingNote]  = useState(false)

  // جلب الطلب بشكل async
  useEffect(() => {
    setLoadingOrder(true)
    getOrder(id)
      .then(o => setOrder(o))
      .catch(() => setOrder(null))
      .finally(() => setLoadingOrder(false))
  }, [id]) // eslint-disable-line

  if (loadingOrder) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
        <div className="w-10 h-10 border-2 border-gray-200 border-t-neutral-900 rounded-full animate-spin" />
        <p className="text-sm text-gray-400">جاري تحميل الطلب...</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
        <p className="text-6xl">🔍</p>
        <p className="text-lg font-black text-neutral-900">الطلب غير موجود</p>
        <p className="text-sm text-gray-400">رقم الطلب #{id} غير موجود في النظام</p>
        <button onClick={() => navigate('/orders')} className="bg-[#18191d] text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-black transition-colors">
          العودة للطلبات
        </button>
      </div>
    )
  }

  const nextStatuses = VALID_ORDER_TRANSITIONS[order.status] || []

  const handleStatusChange = async (newStatus, note = '') => {
    setUpdating(true)
    try {
      // الـ API يستقبل uppercase
      await updateStatus(order.id, newStatus.toUpperCase(), note)
      setOrder(prev => ({
        ...prev,
        status: newStatus.toUpperCase(),
        timeline: [...(prev.timeline || []), {
          status:    newStatus.toUpperCase(),
          note,
          byName:    'أنت',
          createdAt: new Date().toISOString(),
          isSystem:  false,
        }],
      }))
      toast.success(`تم تحديث الحالة إلى "${ORDER_STATUSES[newStatus.toUpperCase()]?.label || newStatus}"`)
    } catch {
      toast.error('فشل تحديث الحالة')
    } finally {
      setUpdating(false)
      setConfirm(null)
    }
  }

  const handleAddNote = async () => {
    if (!noteInput.trim()) return
    try {
      await addNote(order.id, noteInput.trim())
      setOrder(prev => ({
        ...prev,
        timeline: [...(prev.timeline || []), {
          status:    prev.status,
          note:      noteInput.trim(),
          byName:    'أنت',
          createdAt: new Date().toISOString(),
          isSystem:  false,
        }],
      }))
      setNoteInput('')
      setAddingNote(false)
      toast.success('تمت إضافة الملاحظة')
    } catch {
      toast.error('فشل إضافة الملاحظة')
    }
  }

  const statusConfig = ORDER_STATUSES[order.status]

  return (
    <div className="space-y-6 max-w-6xl mx-auto">

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between flex-wrap gap-4">
        {/* Actions */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Next status buttons */}
          {nextStatuses.map(ns => (
            <motion.button key={ns}
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              disabled={updating}
              onClick={() => setConfirm({ status: ns, label: ORDER_STATUSES[ns]?.label })}
              className="text-xs font-bold px-4 py-2 rounded-xl border disabled:opacity-50 transition-opacity"
              style={{ color: ORDER_STATUSES[ns]?.color, backgroundColor: ORDER_STATUSES[ns]?.bg, borderColor: (ORDER_STATUSES[ns]?.color || '#e5e7eb') + '44' }}
            >
              {updating ? '...' : ORDER_STATUSES[ns]?.label}
            </motion.button>
          ))}

          {/* Print */}
          <button className="text-xs font-semibold border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50 flex items-center gap-1.5 text-gray-600 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
            طباعة
          </button>

          {/* Back */}
          <button onClick={() => navigate('/orders')} className="text-xs font-semibold text-gray-500 hover:text-neutral-900 flex items-center gap-1 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
            العودة
          </button>
        </div>

        {/* Title */}
        <div className="text-right">
          <div className="flex items-center gap-3 justify-end">
            <StatusBadge status={order.status} />
            <h1 className="text-2xl font-black text-neutral-900">طلب {order.orderNumber || `#${order.id}`}</h1>
          </div>
          <p className="text-xs text-gray-400 mt-1">{formatDateTime(order.createdAt)}</p>
        </div>
      </motion.div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Left col: Products + Customer + Address */}
        <div className="xl:col-span-2 space-y-5">

          {/* Products */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <h3 className="px-5 py-3.5 text-sm font-black text-neutral-900 border-b border-gray-100 text-right">المنتجات</h3>
            <div className="divide-y divide-gray-50">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center gap-4 px-5 py-3.5">
                  <div className="text-right flex-1 min-w-0">
                    <p className="text-xs font-bold text-neutral-800">{item.productName}</p>
                    <p className="text-[11px] text-gray-400">SKU: {item.productSku} · الكمية: {item.qty}</p>
                  </div>
                  <p className="text-sm font-black text-neutral-900 shrink-0">{formatCurrency(item.total)}</p>
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 shrink-0">
                    <img src={item.image} alt={item.productName} className="w-full h-full object-cover" />
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="px-5 py-4 bg-gray-50/50 border-t border-gray-100 space-y-2 text-right">
              <div className="flex justify-between text-xs text-gray-500"><span>{formatCurrency(order.subtotal)}</span><span>المجموع الفرعي</span></div>
              <div className="flex justify-between text-xs text-gray-500"><span>{formatCurrency(order.shipping)}</span><span>الشحن</span></div>
              {order.discount > 0 && <div className="flex justify-between text-xs text-green-600"><span>− {formatCurrency(order.discount)}</span><span>خصم</span></div>}
              <div className="flex justify-between pt-2 border-t border-gray-200">
                <span className="text-base font-black text-neutral-900">{formatCurrency(order.total)}</span>
                <span className="text-sm font-bold text-neutral-900">الإجمالي</span>
              </div>
            </div>
          </motion.div>

          {/* Customer */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-start justify-between mb-4">
              <Link to={`/customers/${order.customer.id}`} className="text-xs text-blue-500 hover:text-blue-700 font-semibold">
                عرض الملف →
              </Link>
              <h3 className="text-sm font-black text-neutral-900">بيانات العميل</h3>
            </div>
            <div className="grid grid-cols-2 gap-3 text-right">
              {[
                ['الاسم', order.customer.name],
                ['الهاتف', formatPhone(order.customer.phone)],
                ['الإيميل', order.customer.email || '—'],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="text-[10px] text-gray-400 mb-0.5">{k}</p>
                  <p className="text-xs font-semibold text-neutral-800">{v}</p>
                </div>
              ))}
            </div>
            {order.customerNote && (
              <div className="mt-3 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5 text-right">
                <p className="text-[10px] text-amber-600 font-bold mb-1">ملاحظة العميل</p>
                <p className="text-xs text-amber-800">{order.customerNote}</p>
              </div>
            )}
          </motion.div>

          {/* Address + Payment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 text-right">
              <h3 className="text-sm font-black text-neutral-900 mb-3">عنوان التوصيل</h3>
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-neutral-800">{order.address.label}</p>
                <p className="text-xs text-gray-600">{order.address.address}</p>
                {order.address.city && <p className="text-xs text-gray-500">{order.address.city}، {order.address.gov}</p>}
                <p className="text-xs font-mono text-gray-500">{formatPhone(order.address.phone)}</p>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 text-right">
              <h3 className="text-sm font-black text-neutral-900 mb-3">معلومات الدفع</h3>
              <div className="space-y-1.5">
                <div>
                  <p className="text-[10px] text-gray-400">طريقة الدفع</p>
                  <p className="text-xs font-semibold text-neutral-800">{PAYMENT_METHODS[order.paymentMethod]}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400">حالة الدفع</p>
                  <StatusBadge status={order.paymentStatus} size="xs" />
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Right col: Timeline + Notes */}
        <div className="space-y-5">

          {/* Status Timeline */}
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-black text-neutral-900 text-right mb-4">مسار الطلب</h3>
            <div className="relative">
              <div className="absolute right-[11px] top-0 bottom-0 w-px bg-gray-100" />
              <div className="space-y-4">
                {[...(order.timeline || [])].reverse().map((event, i) => {
                  const cfg = ORDER_STATUSES[event.status]
                  return (
                    <motion.div key={i}
                      initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.07 }}
                      className="flex items-start gap-3 text-right relative">
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] text-gray-400">{formatDateTime(event.createdAt || event.at)}</p>
                        {event.note && <p className="text-[11px] text-gray-500 mt-0.5 italic">"{event.note}"</p>}
                        <p className="text-[11px] text-gray-500">بواسطة: {event.byName || event.by}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold" style={{ color: cfg?.color }}>{cfg?.label || event.status}</span>
                      </div>
                      <div className="w-5 h-5 rounded-full border-2 bg-white shrink-0 mt-0.5 z-10" style={{ borderColor: cfg?.color || '#e5e7eb' }} />
                    </motion.div>
                  )
                })}
              </div>
            </div>
          </motion.div>

          {/* Admin Notes */}
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <button onClick={() => setAddingNote(true)} className="text-xs text-blue-500 hover:text-blue-700 font-semibold">+ إضافة</button>
              <h3 className="text-sm font-black text-neutral-900">ملاحظات داخلية</h3>
            </div>

            <AnimatePresence>
              {addingNote && (
                <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                  className="mb-3 space-y-2">
                  <textarea
                    value={noteInput} onChange={e => setNoteInput(e.target.value)}
                    placeholder="اكتب ملاحظة داخلية..." dir="rtl"
                    rows={3}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-right resize-none focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
                  />
                  <div className="flex gap-2 justify-end">
                    <button onClick={() => { setAddingNote(false); setNoteInput('') }} className="text-xs text-gray-400 hover:text-gray-600 font-semibold">إلغاء</button>
                    <button onClick={handleAddNote} disabled={!noteInput.trim()}
                      className="text-xs font-bold bg-neutral-900 text-white px-3 py-1.5 rounded-lg disabled:opacity-40 hover:bg-black transition-colors">
                      حفظ
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-3">
              {/* الملاحظات الداخلية هي timeline entries غير system مع note */}
              {(() => {
                const notes = (order.timeline || []).filter(e => !e.isSystem && e.note)
                return notes.length === 0 && !addingNote ? (
                  <p className="text-xs text-gray-400 text-center py-4">لا توجد ملاحظات داخلية</p>
                ) : (
                  notes.map((note, i) => (
                    <motion.div key={i}
                      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                      className="bg-gray-50 rounded-xl p-3 text-right">
                      <p className="text-xs text-neutral-700">{note.note}</p>
                      <p className="text-[10px] text-gray-400 mt-1">{note.byName || note.by} · {formatDateTime(note.createdAt || note.at)}</p>
                    </motion.div>
                  ))
                )
              })()}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Confirm Status Change Modal */}
      <ConfirmModal
        open={!!confirmAction}
        title={`تغيير الحالة إلى "${confirmAction?.label}"`}
        message={canTransitionOrder(order.status, confirmAction?.status)
          ? `هل تريد تغيير حالة الطلب ${order.orderNumber || order.id} إلى "${confirmAction?.label}"؟`
          : 'هذا التغيير غير مسموح به'
        }
        confirmLabel="تأكيد التغيير"
        variant={confirmAction?.status === 'cancelled' ? 'danger' : 'info'}
        loading={updating}
        onConfirm={() => handleStatusChange(confirmAction.status, '')}
        onCancel={() => setConfirm(null)}
      />
    </div>
  )
}

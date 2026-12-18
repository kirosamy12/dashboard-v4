import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useInventory, MOVEMENT_REASONS } from '../hooks/useInventory'
import { useToast } from '../context/ToastContext'
import { formatDateTime, formatRelative } from '../utils/formatters'

const STATUS_CONFIG = {
  out: { label: 'نفذ',      color: 'text-red-600',   bg: 'bg-red-50',   bar: 'bg-red-500',   border: 'border-red-200' },
  low: { label: 'منخفض',   color: 'text-amber-600', bg: 'bg-amber-50', bar: 'bg-amber-400', border: 'border-amber-200' },
  ok:  { label: 'متاح',    color: 'text-green-600', bg: 'bg-green-50', bar: 'bg-green-500', border: 'border-green-200' },
}

const MOVEMENT_TYPE_CONFIG = {
  RECEIVE: { label: 'استلام بضاعة', color: 'text-green-600',  icon: '+' },
  SALE:    { label: 'بيع',          color: 'text-blue-600',   icon: '-' },
  LOSS:    { label: 'خسارة/تالف',  color: 'text-red-600',    icon: '-' },
  RETURN:  { label: 'إرجاع',       color: 'text-purple-600', icon: '+' },
  MANUAL:  { label: 'تعديل يدوي',  color: 'text-gray-600',   icon: '±' },
}

function StockBar({ qty, threshold }) {
  const max = threshold * 4
  const pct = Math.min((qty / max) * 100, 100)
  const status = qty === 0 ? 'out' : qty <= threshold ? 'low' : 'ok'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5 }} className={`h-full rounded-full ${STATUS_CONFIG[status].bar}`} />
      </div>
      <span className={`text-xs font-bold shrink-0 ${STATUS_CONFIG[status].color}`}>{qty}</span>
    </div>
  )
}

function EditModal({ item, onClose, onSave }) {
  const [qty,    setQty]    = useState(String(item.stock ?? item.qty ?? ''))
  const [reason, setReason] = useState('RECEIVE')
  const [note,   setNote]   = useState('')
  const [saving, setSaving] = useState(false)

  const diff = Number(qty) - (item.stock ?? item.qty ?? 0)

  const handleSave = async () => {
    if (qty === '' || isNaN(Number(qty)) || Number(qty) < 0) return
    setSaving(true)
    await onSave(item.productId, Number(qty), reason, note)
    setSaving(false)
    onClose()
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <motion.div initial={{ scale: 0.92, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 16 }}
        onClick={e => e.stopPropagation()}
        className="relative z-10 bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm space-y-4">

        {/* Product info */}
        <div className="flex items-center gap-3 text-right">
          <div className="flex-1">
            <p className="text-sm font-black text-neutral-900">{item.nameAr || item.name}</p>
            <p className="text-[11px] text-gray-400 font-mono">{item.sku}</p>
          </div>
          <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 shrink-0">
            <img src={item.mainImage || item.image || ''} alt="" className="w-full h-full object-cover" />
          </div>
        </div>

        <div className="border-t border-gray-100" />

        {/* Current stock */}
        <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-2.5">
          <span className="text-lg font-black text-neutral-900">{item.stock ?? item.qty} قطعة</span>
          <span className="text-xs text-gray-500">المخزون الحالي</span>
        </div>

        {/* New quantity */}
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">الكمية الجديدة *</label>
          <div className="flex items-center gap-2">
            <input type="number" value={qty} onChange={e => setQty(e.target.value)} min="0"
              dir="ltr" className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-left focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white" />
            {diff !== 0 && (
              <span className={`text-sm font-bold px-2.5 py-1 rounded-lg ${diff > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {diff > 0 ? `+${diff}` : diff}
              </span>
            )}
          </div>
        </div>

        {/* Reason */}
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">السبب *</label>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(MOVEMENT_REASONS).map(([k, v]) => (
              <button key={k} type="button" onClick={() => setReason(k)}
                className={`text-[11px] font-semibold px-3 py-2 rounded-xl border transition-colors text-right ${reason === k ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}>
                {v}
              </button>
            ))}
          </div>
        </div>

        {/* Note */}
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">ملاحظة (اختياري)</label>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="مثال: دفعة نوفمبر" dir="rtl"
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white" />
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 h-10 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
            إلغاء
          </button>
          <button onClick={handleSave} disabled={saving || qty === '' || isNaN(Number(qty))}
            className="flex-1 h-10 bg-[#18191d] text-white rounded-xl text-sm font-bold hover:bg-black disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
            {saving
              ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />جاري...</>
              : 'حفظ التعديل'
            }
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function Inventory() {
  const toast = useToast()
  const { items, movements, loading, filter, setFilter, updateStock, getStockStatus, counts } = useInventory()
  const [editItem,  setEditItem]  = useState(null)
  const [activeTab, setActiveTab] = useState('stock') // stock | movements

  const handleSave = async (productId, qty, reason, note) => {
    await updateStock(productId, qty, reason, note)
    toast.success('تم تحديث المخزون')
  }

  const FILTER_TABS = [
    { id: 'all', label: `الكل (${counts.all})` },
    { id: 'out', label: `نفذ (${counts.out})`,      color: 'text-red-600' },
    { id: 'low', label: `منخفض (${counts.low})`,    color: 'text-amber-600' },
    { id: 'ok',  label: `متاح (${counts.ok})`,      color: 'text-green-600' },
  ]

  return (
    <div className="space-y-5">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <button className="inline-flex items-center gap-1.5 text-xs font-semibold border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50 transition-colors text-gray-600">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
            تصدير
          </button>
          <button className="inline-flex items-center gap-1.5 text-xs font-semibold border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50 transition-colors text-gray-600">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
            استيراد
          </button>
        </div>
        <h1 className="text-2xl font-black text-neutral-900">المخزون</h1>
      </motion.div>

      {/* Main tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-0">
        {[{ id: 'stock', label: 'الجدول' }, { id: 'movements', label: 'سجل الحركات' }].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`text-sm font-bold pb-3 px-1 border-b-2 transition-colors ${activeTab === t.id ? 'border-neutral-900 text-neutral-900' : 'border-transparent text-gray-400 hover:text-neutral-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Stock Table ──────────────────────────────────────────────── */}
      {activeTab === 'stock' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          {/* Status filter chips */}
          <div className="flex items-center gap-2 flex-wrap">
            {FILTER_TABS.map(ft => (
              <button key={ft.id} onClick={() => setFilter(ft.id)}
                className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-colors ${filter === ft.id ? 'bg-neutral-900 text-white border-neutral-900' : `bg-white border-gray-200 hover:border-neutral-400 ${ft.color || 'text-gray-500'}`}`}>
                {ft.label}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <table className="w-full text-right">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/80">
                  {['', 'المنتج', 'SKU', 'الفئة', 'المخزون', 'الحد الأدنى', 'الحالة', 'آخر تحديث', ''].map((h, i) => (
                    <th key={i} className="px-4 py-2.5 text-[10px] font-bold text-gray-500 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 9 }).map((_, j) => (
                        <td key={j} className="px-4 py-3.5">
                          <div className="h-3 rounded bg-gray-100 animate-pulse" style={{ width: `${50 + Math.random() * 50}%` }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : items.map((item, i) => {
                  const status = getStockStatus(item.stock, item.stockThreshold)
                  const cfg = STATUS_CONFIG[status]
                  return (
                    <motion.tr key={item.productId}
                      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-4 py-3">
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 shrink-0">
                          <img src={item.mainImage || ''} alt="" className="w-full h-full object-cover" />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-bold text-neutral-900 max-w-[160px] truncate">{item.nameAr}</p>
                      </td>
                      <td className="px-4 py-3 text-[11px] font-mono text-gray-500">{item.sku}</td>
                      <td className="px-4 py-3">
                        <span className="text-[11px] text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">{item.categoryName}</span>
                      </td>
                      <td className="px-4 py-3 min-w-[120px]">
                        <StockBar qty={item.stock} threshold={item.stockThreshold} />
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{item.stockThreshold}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${cfg.color} ${cfg.bg} ${cfg.border}`}>
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-gray-400 whitespace-nowrap">
                        {formatRelative(item.lastUpdated)}
                      </td>
                      <td className="px-4 py-3">
                        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                          onClick={() => setEditItem(item)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-100 text-gray-500 transition-colors">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                        </motion.button>
                      </td>
                    </motion.tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* ── Movements Log ────────────────────────────────────────────── */}
      {activeTab === 'movements' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-right">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/80">
                {['التاريخ', 'المنتج', 'النوع', 'الكمية', 'قبل', 'بعد', 'بواسطة', 'ملاحظة'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-[10px] font-bold text-gray-500 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {movements.map((m, i) => {
                const typeCfg = MOVEMENT_TYPE_CONFIG[m.type] || { label: m.type, color: 'text-gray-600', icon: '?' }
                return (
                  <motion.tr key={m.id}
                    initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-4 py-3 text-[11px] text-gray-400 whitespace-nowrap">{formatRelative(m.createdAt || m.at)}</td>
                    <td className="px-4 py-3 text-xs font-bold text-neutral-900 max-w-[140px] truncate">{m.product?.nameAr || m.productName}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[11px] font-semibold ${typeCfg.color}`}>{typeCfg.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-sm font-black ${m.qty > 0 ? 'text-green-600' : 'text-red-500'}`}>
                        {m.qty > 0 ? `+${m.qty}` : m.qty}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 font-mono">{m.before}</td>
                    <td className="px-4 py-3 text-xs font-bold text-neutral-900 font-mono">{m.after}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{m.byName || m.by}</td>
                    <td className="px-4 py-3 text-[11px] text-gray-400 italic max-w-[120px] truncate">{m.note || '—'}</td>
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
        </motion.div>
      )}

      {/* Edit Modal */}
      <AnimatePresence>
        {editItem && (
          <EditModal item={editItem} onClose={() => setEditItem(null)} onSave={handleSave} />
        )}
      </AnimatePresence>
    </div>
  )
}

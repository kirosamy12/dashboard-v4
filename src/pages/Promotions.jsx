import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ConfirmModal from '../components/common/ConfirmModal'
import StatusBadge from '../components/common/StatusBadge'
import { usePromotions, COUPON_TYPES, EMPTY_COUPON, EMPTY_BANNER } from '../hooks/usePromotions'
import { useToast } from '../context/ToastContext'
import { formatDate } from '../utils/formatters'

// ─── Coupon Form ──────────────────────────────────────────────────────────────

function CouponForm({ initial, onSave, onCancel, generateCode }) {
  const [form, setForm] = useState(() => ({ ...EMPTY_COUPON, ...initial }))
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => { const n = { ...e }; delete n[k]; return n }) }

  const validate = () => {
    const e = {}
    if (!form.code.trim()) e.code = 'الكود مطلوب'
    if (!form.value && form.type !== 'FREE_SHIPPING') e.value = 'القيمة مطلوبة'
    if (!form.startDate) e.startDate = 'تاريخ البداية مطلوب'
    if (!form.endDate)   e.endDate   = 'تاريخ الانتهاء مطلوب'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    await onSave({ ...form, value: Number(form.value) || 0, minOrder: Number(form.minOrder) || 0, maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null, usageLimit: Number(form.usageLimit) || 0, usageLimitPerUser: Number(form.usageLimitPerUser) || 1 })
    setSaving(false)
  }

  const inp = (key) => `w-full border ${errors[key] ? 'border-red-400 ring-1 ring-red-200' : 'border-gray-200'} rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all`

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
      <h3 className="text-sm font-black text-neutral-900 text-right">{initial?.id ? 'تعديل الكوبون' : 'كوبون جديد'}</h3>

      {/* Code + type */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">كود الخصم *</label>
          <div className="flex gap-2">
            <button type="button" onClick={() => set('code', generateCode())}
              className="shrink-0 px-3 py-2.5 border border-gray-200 rounded-xl text-xs font-semibold hover:bg-gray-50 transition-colors text-gray-600" title="توليد تلقائي">
              🎲
            </button>
            <input value={form.code} onChange={e => set('code', e.target.value.toUpperCase())} placeholder="SAVE10" dir="ltr" className={inp('code')} />
          </div>
          {errors.code && <p className="text-[10px] text-red-500 mt-1 text-right">{errors.code}</p>}
        </div>
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">نوع الخصم *</label>
          <div className="relative">
            <select value={form.type} onChange={e => set('type', e.target.value)} dir="rtl"
              className={`${inp('type')} appearance-none`}>
              {Object.entries(COUPON_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
          </div>
        </div>
      </div>

      {/* Value + min order + max discount */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {form.type !== 'FREE_SHIPPING' && (
          <div>
            <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">
              {form.type === 'PERCENTAGE' ? 'النسبة (%)' : 'القيمة (جم)'} *
            </label>
            <input type="number" value={form.value} onChange={e => set('value', e.target.value)} placeholder="0" dir="ltr" className={inp('value')} />
            {errors.value && <p className="text-[10px] text-red-500 mt-1 text-right">{errors.value}</p>}
          </div>
        )}
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">الحد الأدنى للطلب (جم)</label>
          <input type="number" value={form.minOrder} onChange={e => set('minOrder', e.target.value)} placeholder="0" dir="ltr" className={inp('minOrder')} />
        </div>
        {form.type === 'PERCENTAGE' && (
          <div>
            <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">الحد الأقصى للخصم (جم)</label>
            <input type="number" value={form.maxDiscount || ''} onChange={e => set('maxDiscount', e.target.value)} placeholder="اختياري" dir="ltr" className={inp('maxDiscount')} />
          </div>
        )}
      </div>

      {/* Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">تاريخ البداية *</label>
          <input type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)} className={inp('startDate')} />
          {errors.startDate && <p className="text-[10px] text-red-500 mt-1 text-right">{errors.startDate}</p>}
        </div>
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">تاريخ الانتهاء *</label>
          <input type="date" value={form.endDate} onChange={e => set('endDate', e.target.value)} className={inp('endDate')} />
          {errors.endDate && <p className="text-[10px] text-red-500 mt-1 text-right">{errors.endDate}</p>}
        </div>
      </div>

      {/* Usage limits */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">عدد مرات الاستخدام الكلي (0 = لا حد)</label>
          <input type="number" value={form.usageLimit} onChange={e => set('usageLimit', e.target.value)} placeholder="0" dir="ltr" className={inp('usageLimit')} />
        </div>
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">عدد مرات الاستخدام لكل عميل</label>
          <input type="number" value={form.usageLimitPerUser} onChange={e => set('usageLimitPerUser', e.target.value)} placeholder="1" dir="ltr" className={inp('usageLimitPerUser')} />
        </div>
      </div>

      {/* Status */}
      <div className="flex items-center gap-3 justify-end">
        <span className="text-sm text-neutral-700">الكوبون نشط</span>
        <button type="button" onClick={() => set('status', form.status === 'active' ? 'disabled' : 'active')}
          className={`w-10 h-5 rounded-full relative transition-colors ${form.status === 'active' ? 'bg-green-500' : 'bg-gray-300'}`}>
          <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.status === 'active' ? 'right-0.5' : 'left-0.5'}`} />
        </button>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 justify-end pt-1">
        <button onClick={onCancel} className="text-xs font-semibold text-gray-500 hover:text-neutral-900 border border-gray-200 px-3 py-2 rounded-xl transition-colors">إلغاء</button>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={handleSave} disabled={saving}
          className="text-xs font-bold bg-[#18191d] text-white px-4 py-2 rounded-xl hover:bg-black disabled:opacity-60 transition-colors flex items-center gap-2">
          {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />جاري...</> : (initial?.id ? 'حفظ التعديلات' : 'إضافة الكوبون')}
        </motion.button>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const POSITION_LABELS = { HERO: 'Hero Banner', PROMO: 'Promo Banner', POPUP: 'Popup' }

export default function Promotions() {
  const toast = useToast()
  const { coupons, banners, saveCoupon, deleteCoupon, toggleCoupon, generateCode, saveBanner, deleteBanner, toggleBanner } = usePromotions()

  const [activeTab,    setActiveTab]    = useState('coupons')
  const [showCouponForm, setShowCouponForm] = useState(false)
  const [editCoupon,   setEditCoupon]   = useState(null)
  const [confirmDel,   setConfirmDel]   = useState(null)
  const [deleting,     setDeleting]     = useState(false)
  const [showBannerForm, setShowBannerForm] = useState(false)
  const [editBanner,   setEditBanner]   = useState(null)
  const [bannerForm,   setBannerForm]   = useState(EMPTY_BANNER)

  const handleSaveCoupon = async (data) => {
    await saveCoupon(data, editCoupon?.id)
    toast.success(editCoupon?.id ? 'تم تعديل الكوبون' : 'تم إضافة الكوبون')
    setShowCouponForm(false)
    setEditCoupon(null)
  }

  const handleDeleteCoupon = async () => {
    setDeleting(true)
    await deleteCoupon(confirmDel.id)
    toast.success('تم حذف الكوبون')
    setConfirmDel(null)
    setDeleting(false)
  }

  const handleSaveBanner = async () => {
    await saveBanner(bannerForm, editBanner?.id)
    toast.success(editBanner?.id ? 'تم تعديل البانر' : 'تم إضافة البانر')
    setShowBannerForm(false)
    setEditBanner(null)
    setBannerForm(EMPTY_BANNER)
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={() => { if (activeTab === 'coupons') { setEditCoupon(null); setShowCouponForm(true) } else { setEditBanner(null); setBannerForm(EMPTY_BANNER); setShowBannerForm(true) } }}
          className="inline-flex items-center gap-2 bg-[#18191d] text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-black transition-colors">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
          {activeTab === 'coupons' ? 'كوبون جديد' : 'بانر جديد'}
        </motion.button>
        <h1 className="text-2xl font-black text-neutral-900">العروض</h1>
      </motion.div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200">
        {[{ id: 'coupons', label: 'الكوبونات' }, { id: 'banners', label: 'البانرات' }].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`text-sm font-bold pb-3 px-4 border-b-2 transition-colors ${activeTab === t.id ? 'border-neutral-900 text-neutral-900' : 'border-transparent text-gray-400 hover:text-neutral-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Coupons ───────────────────────────────────────────────── */}
      {activeTab === 'coupons' && (
        <div className="space-y-4">
          <AnimatePresence>
            {showCouponForm && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <CouponForm initial={editCoupon || {}} onSave={handleSaveCoupon}
                  onCancel={() => { setShowCouponForm(false); setEditCoupon(null) }}
                  generateCode={generateCode} />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Table header */}
            <div className="grid text-right border-b border-gray-100 bg-gray-50/80 py-2.5 px-4 text-[10px] font-bold text-gray-500"
              style={{ gridTemplateColumns: '1.5fr 1fr 1fr 1fr 1.2fr 1fr 1fr' }}>
              {['الكود', 'النوع', 'القيمة', 'الاستخدام', 'الصلاحية', 'الحالة', 'الإجراءات'].map(h => <span key={h}>{h}</span>)}
            </div>

            {coupons.map((c, i) => {
              const usagePct = c.usageLimit > 0 ? Math.round((c.usedCount / c.usageLimit) * 100) : null
              const isExpired = new Date(c.endDate) < new Date()
              return (
                <motion.div key={c.id}
                  initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="grid text-right px-4 py-3.5 border-b border-gray-50 last:border-0 hover:bg-gray-50/60 transition-colors items-center"
                  style={{ gridTemplateColumns: '1.5fr 1fr 1fr 1fr 1.2fr 1fr 1fr' }}>
                  {/* Code */}
                  <span className="text-xs font-black font-mono text-neutral-900">{c.code}</span>
                  {/* Type */}
                  <span className="text-[11px] text-gray-500">{COUPON_TYPES[c.type]?.label}</span>
                  {/* Value */}
                  <span className="text-xs font-bold text-neutral-900">
                    {c.type === 'PERCENTAGE' ? `${c.value}%` : c.type === 'FIXED' ? `${c.value} جم` : 'مجاني'}
                  </span>
                  {/* Usage */}
                  <div className="space-y-1">
                    <span className="text-[11px] text-gray-500">
                      {c.usedCount} {c.usageLimit > 0 ? `/ ${c.usageLimit}` : ''}
                    </span>
                    {usagePct !== null && (
                      <div className="h-1 w-16 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${usagePct >= 90 ? 'bg-red-400' : usagePct >= 70 ? 'bg-amber-400' : 'bg-green-400'}`}
                          style={{ width: `${usagePct}%` }} />
                      </div>
                    )}
                  </div>
                  {/* Validity */}
                  <div>
                    <p className="text-[10px] text-gray-500">{formatDate(c.startDate, { day: 'numeric', month: 'short' })} — {formatDate(c.endDate, { day: 'numeric', month: 'short' })}</p>
                    {isExpired && <span className="text-[9px] font-bold text-red-500">منتهي</span>}
                  </div>
                  {/* Status */}
                  <StatusBadge status={c.status} />
                  {/* Actions */}
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => { setEditCoupon(c); setShowCouponForm(true) }}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-100 text-gray-400 hover:text-neutral-900 transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                    </button>
                    <button onClick={() => { toggleCoupon(c.id, c.status); toast.info(c.status === 'active' ? 'تم إيقاف الكوبون' : 'تم تفعيل الكوبون') }}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${c.status === 'active' ? 'hover:bg-amber-100 text-amber-500' : 'hover:bg-green-100 text-green-500'}`}>
                      {c.status === 'active'
                        ? <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                        : <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                      }
                    </button>
                    <button onClick={() => setConfirmDel({ id: c.id, code: c.code })}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-100 text-red-400 transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                    </button>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Banners ───────────────────────────────────────────────── */}
      {activeTab === 'banners' && (
        <div className="space-y-4">
          <AnimatePresence>
            {showBannerForm && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
                <h3 className="text-sm font-black text-neutral-900 text-right">{editBanner?.id ? 'تعديل البانر' : 'بانر جديد'}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { key: 'title', label: 'العنوان', placeholder: 'عنوان البانر', dir: 'rtl' },
                    { key: 'link',  label: 'الرابط', placeholder: '/category/washers', dir: 'ltr' },
                    { key: 'startDate', label: 'تاريخ البداية', type: 'date' },
                    { key: 'endDate',   label: 'تاريخ الانتهاء', type: 'date' },
                  ].map(f => (
                    <div key={f.key}>
                      <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">{f.label}</label>
                      <input type={f.type || 'text'} value={bannerForm[f.key]} placeholder={f.placeholder} dir={f.dir || 'rtl'}
                        onChange={e => setBannerForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
                    </div>
                  ))}
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">الموقع</label>
                    <div className="relative">
                      <select value={bannerForm.position} onChange={e => setBannerForm(prev => ({ ...prev, position: e.target.value }))}
                        dir="rtl" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 appearance-none">
                        {Object.entries(POSITION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 justify-end self-end pb-2">
                    <span className="text-sm text-neutral-700">نشط</span>
                    <button type="button" onClick={() => setBannerForm(prev => ({ ...prev, status: prev.status === 'active' ? 'disabled' : 'active' }))}
                      className={`w-10 h-5 rounded-full relative transition-colors ${bannerForm.status === 'active' ? 'bg-green-500' : 'bg-gray-300'}`}>
                      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${bannerForm.status === 'active' ? 'right-0.5' : 'left-0.5'}`} />
                    </button>
                  </div>
                </div>
                <div className="flex gap-3 justify-end">
                  <button onClick={() => { setShowBannerForm(false); setEditBanner(null); setBannerForm(EMPTY_BANNER) }}
                    className="text-xs font-semibold text-gray-500 border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50">إلغاء</button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={handleSaveBanner}
                    className="text-xs font-bold bg-[#18191d] text-white px-4 py-2 rounded-xl hover:bg-black">
                    {editBanner?.id ? 'حفظ' : 'إضافة البانر'}
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {banners.map((b, i) => (
              <motion.div key={b.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden group">
                <div className="relative aspect-video bg-gray-100 overflow-hidden">
                  {b.image ? (
                    <img src={b.image} alt={b.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                      <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"/></svg>
                    </div>
                  )}
                  <div className="absolute top-2 right-2 flex gap-1">
                    <span className="text-[9px] font-bold bg-neutral-900/80 backdrop-blur-sm text-white px-2 py-0.5 rounded-full">
                      {POSITION_LABELS[b.position]}
                    </span>
                    <StatusBadge status={b.status} size="xs" />
                  </div>
                </div>
                <div className="p-3 space-y-2">
                  <p className="text-xs font-bold text-neutral-900 text-right">{b.title}</p>
                  <p className="text-[10px] text-gray-400 text-right font-mono">{b.link}</p>
                  <p className="text-[10px] text-gray-400 text-right">
                    {formatDate(b.startDate, { day: 'numeric', month: 'short' })} — {formatDate(b.endDate, { day: 'numeric', month: 'short' })}
                  </p>
                  <div className="flex items-center gap-2 justify-end pt-1">
                    <button onClick={() => { deleteBanner(b.id); toast.success('تم حذف البانر') }}
                      className="w-7 h-7 rounded-lg hover:bg-red-100 text-red-400 flex items-center justify-center transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                    </button>
                    <button onClick={() => { toggleBanner(b.id, b.status); toast.info('تم تغيير حالة البانر') }}
                      className="w-7 h-7 rounded-lg hover:bg-amber-100 text-amber-500 flex items-center justify-center transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                    </button>
                    <button onClick={() => { setEditBanner(b); setBannerForm({ title: b.title, image: b.image, link: b.link, position: b.position, startDate: b.startDate, endDate: b.endDate, order: b.order, status: b.status }); setShowBannerForm(true) }}
                      className="w-7 h-7 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-neutral-900 flex items-center justify-center transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <ConfirmModal open={!!confirmDel} title={`حذف كوبون "${confirmDel?.code}"`}
        message="لا يمكن التراجع عن هذا الإجراء." confirmLabel="حذف" variant="danger" loading={deleting}
        onConfirm={handleDeleteCoupon} onCancel={() => setConfirmDel(null)} />
    </div>
  )
}

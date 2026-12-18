import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import StatusBadge from '../components/common/StatusBadge'
import ConfirmModal from '../components/common/ConfirmModal'
import { useBrands, AVAILABLE_USERS, EMPTY_BRAND } from '../hooks/useBrands'
import { useToast } from '../context/ToastContext'
import { formatCurrency, formatDate } from '../utils/formatters'

// ─── Brand Logo Placeholder ───────────────────────────────────────────────────

function BrandAvatar({ name, size = 10 }) {
  const initials = name ? name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() : '?'
  const colors   = ['#18191d', '#3b82f6', '#8b5cf6', '#16a34a', '#ea580c', '#0891b2']
  const bg       = colors[(name?.charCodeAt(0) || 0) % colors.length]
  return (
    <div
      className={`w-${size} h-${size} rounded-2xl flex items-center justify-center text-white font-black text-sm shrink-0`}
      style={{ backgroundColor: bg }}
    >
      {initials}
    </div>
  )
}

// ─── Brand Form ───────────────────────────────────────────────────────────────

function BrandForm({ initial, onSave, onCancel }) {
  const isEdit = !!initial?.id
  const [form, setForm] = useState({ ...EMPTY_BRAND, ...initial })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }))
    if (errors[k]) setErrors(e => { const n = { ...e }; delete n[k]; return n })
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim())  e.name  = 'اسم البراند مطلوب'
    if (form.email && !/\S+@\S+\.\S+/.test(form.email)) e.email = 'إيميل غير صحيح'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    await onSave(form, initial?.id)
    setSaving(false)
  }

  const inp = (key) =>
    `w-full border ${errors[key] ? 'border-red-400 ring-1 ring-red-200' : 'border-gray-200'} rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all`

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4"
    >
      <h3 className="text-sm font-black text-neutral-900 text-right">
        {isEdit ? 'تعديل البراند' : 'براند جديد'}
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Name */}
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">اسم البراند *</label>
          <input value={form.name} onChange={e => set('name', e.target.value)}
            placeholder="مثال: LG Egypt" dir="rtl" className={inp('name')} />
          {errors.name && <p className="text-[10px] text-red-500 mt-0.5 text-right">{errors.name}</p>}
        </div>
        {/* Email */}
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">الإيميل</label>
          <input value={form.email} onChange={e => set('email', e.target.value)}
            placeholder="info@brand.com" dir="ltr" className={inp('email')} />
          {errors.email && <p className="text-[10px] text-red-500 mt-0.5 text-right">{errors.email}</p>}
        </div>
        {/* Phone */}
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">الهاتف</label>
          <input value={form.phone} onChange={e => set('phone', e.target.value)}
            placeholder="01xxxxxxxxx" dir="ltr" className={inp('phone')} />
        </div>
        {/* Website */}
        <div>
          <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">الموقع الإلكتروني</label>
          <input value={form.website} onChange={e => set('website', e.target.value)}
            placeholder="www.brand.com" dir="ltr" className={inp('website')} />
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">الوصف</label>
        <textarea value={form.description} onChange={e => set('description', e.target.value)}
          rows={2} dir="rtl" placeholder="وصف مختصر للبراند..."
          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 resize-none" />
      </div>

      {/* Status */}
      <div className="flex items-center gap-3 justify-end">
        <span className="text-sm text-neutral-700">البراند نشط</span>
        <button type="button" onClick={() => set('status', form.status === 'active' ? 'disabled' : 'active')}
          className={`w-10 h-5 rounded-full relative transition-colors ${form.status === 'active' ? 'bg-green-500' : 'bg-gray-300'}`}>
          <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.status === 'active' ? 'right-0.5' : 'left-0.5'}`} />
        </button>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 justify-end pt-1 border-t border-gray-100">
        <button onClick={onCancel}
          className="text-xs font-semibold text-gray-500 hover:text-neutral-900 border border-gray-200 px-3 py-2 rounded-xl transition-colors">
          إلغاء
        </button>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
          onClick={handleSave} disabled={saving}
          className="text-xs font-bold bg-[#18191d] text-white px-4 py-2 rounded-xl hover:bg-black disabled:opacity-60 transition-colors flex items-center gap-2">
          {saving
            ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />جاري...</>
            : (isEdit ? 'حفظ التعديلات' : 'إضافة البراند')
          }
        </motion.button>
      </div>
    </motion.div>
  )
}

// ─── Brand Detail Panel ───────────────────────────────────────────────────────

function BrandPanel({ brand, onClose, onAddUser, onRemoveUser }) {
  const [selectedUser, setSelectedUser] = useState('')

  const brandUsers = (brand.users || [])
  const freeUsers  = []  // يتعبّأ من useUsers لو محتاج

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white rounded-2xl border border-gray-100 shadow-xl p-5 space-y-5 sticky top-24"
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <button onClick={onClose} className="text-gray-400 hover:text-neutral-900 transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
          </svg>
        </button>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <h3 className="text-sm font-black text-neutral-900">{brand.name}</h3>
            <StatusBadge status={brand.status} size="xs" />
          </div>
          <BrandAvatar name={brand.name} size={12} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'المنتجات',  value: brand.productCount, icon: '📦' },
          { label: 'المبيعات',  value: brand.totalSales ? formatCurrency(brand.totalSales) : '—', icon: '💰' },
        ].map((s, i) => (
          <div key={i} className="bg-gray-50 rounded-xl p-3 text-right">
            <p className="text-xs text-gray-400">{s.icon} {s.label}</p>
            <p className="text-sm font-black text-neutral-900 mt-0.5">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Info */}
      <div className="space-y-2 text-right">
        {brand.description && <p className="text-xs text-gray-500 leading-relaxed">{brand.description}</p>}
        <div className="space-y-1.5 text-right">
          {[
            ['الإيميل',  brand.email],
            ['الهاتف',   brand.phone],
            ['الموقع',   brand.website],
            ['التسجيل',  formatDate(brand.createdAt)],
          ].filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-50 last:border-0">
              <span className="text-neutral-700 font-medium truncate">{v}</span>
              <span className="text-gray-400 shrink-0">{k}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Users */}
      <div className="space-y-3">
        <h4 className="text-xs font-black text-neutral-900 text-right">المستخدمين المرتبطين</h4>

        {/* Existing users */}
        <div className="space-y-2">
          {brandUsers.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-3">لا يوجد مستخدمين مرتبطين</p>
          ) : (
            brandUsers.map(u => (
              <div key={u.id} className="flex items-center justify-between gap-2 bg-gray-50 rounded-xl px-3 py-2.5">
                <button
                  onClick={() => onRemoveUser(brand.id, u.id)}
                  className="text-red-400 hover:text-red-600 transition-colors shrink-0"
                  title="إزالة">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
                  </svg>
                </button>
                <div className="text-right flex-1 min-w-0">
                  <p className="text-xs font-bold text-neutral-900 truncate">{u.name}</p>
                  <p className="text-[10px] text-gray-400">{u.email}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add user */}
        {freeUsers.length > 0 && (
          <div className="flex items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={() => { if (selectedUser) { onAddUser(brand.id, selectedUser); setSelectedUser('') } }}
              disabled={!selectedUser}
              className="shrink-0 px-3 py-2 bg-[#18191d] text-white text-xs font-bold rounded-xl hover:bg-black disabled:opacity-40 transition-colors">
              + إضافة
            </motion.button>
            <div className="relative flex-1">
              <select value={selectedUser} onChange={e => setSelectedUser(e.target.value)} dir="rtl"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 appearance-none">
                <option value="">اختر مستخدم...</option>
                {freeUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Brands() {
  const toast = useToast()
  const { brands, saveBrand, deleteBrand, toggleStatus, addUser, removeUser } = useBrands()

  const [showForm,    setShowForm]    = useState(false)
  const [editBrand,   setEditBrand]   = useState(null)
  const [selectedBrand, setSelectedBrand] = useState(null)
  const [confirmDel,  setConfirmDel]  = useState(null)
  const [deleting,    setDeleting]    = useState(false)
  const [search,      setSearch]      = useState('')

  const filtered = brands.filter(b =>
    !search || b.name.toLowerCase().includes(search.toLowerCase())
  )

  const handleSave = async (data, id) => {
    await saveBrand(data, id)
    toast.success(id ? 'تم تعديل البراند' : 'تم إضافة البراند')
    setShowForm(false)
    setEditBrand(null)
  }

  const handleDelete = async () => {
    setDeleting(true)
    await deleteBrand(confirmDel.id)
    if (selectedBrand?.id === confirmDel.id) setSelectedBrand(null)
    toast.success('تم حذف البراند')
    setConfirmDel(null)
    setDeleting(false)
  }

  const handleToggle = (id, name, status) => {
    toggleStatus(id, status)
    toast.info(status === 'active' ? `تم تعطيل "${name}"` : `تم تفعيل "${name}"`)
    if (selectedBrand?.id === id) {
      setSelectedBrand(prev => ({ ...prev, status: prev.status === 'active' ? 'disabled' : 'active' }))
    }
  }

  const handleAddUser = (brandId, userId) => {
    addUser(brandId, userId)
    const brand  = brands.find(b => b.id === brandId)
    const user   = AVAILABLE_USERS.find(u => u.id === userId)
    toast.success(`تم إضافة ${user?.name} لـ ${brand?.name}`)
    if (selectedBrand?.id === brandId) {
      setSelectedBrand(prev => ({ ...prev, users: [...prev.users, userId] }))
    }
  }

  const handleRemoveUser = (brandId, userId) => {
    removeUser(brandId, userId)
    const user = AVAILABLE_USERS.find(u => u.id === userId)
    toast.warning(`تم إزالة ${user?.name}`)
    if (selectedBrand?.id === brandId) {
      setSelectedBrand(prev => ({ ...prev, users: prev.users.filter(u => u !== userId) }))
    }
  }

  return (
    <div className="space-y-5">

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
            <input type="text" dir="rtl" placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)}
              className="pr-9 pl-3 py-2 text-xs border border-gray-200 rounded-xl w-44 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all" />
          </div>
          <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-lg font-semibold">{filtered.length} براند</span>
        </div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-black text-neutral-900">البراندات</h1>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => { setEditBrand(null); setShowForm(true) }}
            className="inline-flex items-center gap-2 bg-[#18191d] text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-black transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
            </svg>
            براند جديد
          </motion.button>
        </div>
      </motion.div>

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <BrandForm
            initial={editBrand || {}}
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditBrand(null) }}
          />
        )}
      </AnimatePresence>

      {/* Main layout: grid + side panel */}
      <div className={`grid gap-5 ${selectedBrand ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'}`}>

        {/* Brands grid */}
        <div className={selectedBrand ? 'lg:col-span-2' : ''}>
          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center justify-center py-20 gap-4 text-center">
              <span className="text-5xl">🏪</span>
              <p className="text-sm font-bold text-neutral-700">لا توجد براندات</p>
              <p className="text-xs text-gray-400">أضف براندك الأول</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filtered.map((brand, i) => (
                <motion.div
                  key={brand.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -3 }}
                  onClick={() => setSelectedBrand(selectedBrand?.id === brand.id ? null : brand)}
                  className={`bg-white rounded-2xl border-2 shadow-sm p-4 cursor-pointer transition-all ${selectedBrand?.id === brand.id ? 'border-neutral-900' : 'border-gray-100 hover:border-gray-300'}`}
                >
                  {/* Header */}
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0 text-right space-y-1">
                      <div className="flex items-center gap-2 justify-end">
                        <StatusBadge status={brand.status} size="xs" />
                        <h3 className="text-sm font-black text-neutral-900 truncate">{brand.name}</h3>
                      </div>
                      {brand.description && (
                        <p className="text-[11px] text-gray-400 leading-tight line-clamp-2">{brand.description}</p>
                      )}
                    </div>
                    <BrandAvatar name={brand.name} size={12} />
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <div className="bg-gray-50 rounded-xl px-3 py-2 text-right">
                      <p className="text-[10px] text-gray-400">المنتجات</p>
                      <p className="text-sm font-black text-neutral-900">{brand.productCount}</p>
                    </div>
                    <div className="bg-gray-50 rounded-xl px-3 py-2 text-right">
                      <p className="text-[10px] text-gray-400">المبيعات</p>
                      <p className="text-sm font-black text-neutral-900">{brand.totalSales ? formatCurrency(brand.totalSales) : '—'}</p>
                    </div>
                  </div>

                  {/* Users badges */}
                  {(brand.users || []).length > 0 && (
                    <div className="flex items-center gap-1 mt-3 justify-end flex-wrap">
                      <span className="text-[10px] text-gray-400">المستخدمون:</span>
                      {(brand.users || []).slice(0, 3).map(uid => {
                        const u = AVAILABLE_USERS.find(x => x.id === uid)
                        return u ? (
                          <span key={uid} className="text-[9px] font-semibold bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded-full">{u.name}</span>
                        ) : null
                      })}
                      {(brand.users || []).length > 3 && (
                        <span className="text-[9px] font-semibold bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded-full">+{brand.users.length - 3}</span>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-gray-50 justify-end"
                    onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => { setEditBrand(brand); setShowForm(true) }}
                      title="تعديل"
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-100 text-gray-400 hover:text-neutral-900 transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleToggle(brand.id, brand.name, brand.status)}
                      title={brand.status === 'active' ? 'تعطيل' : 'تفعيل'}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${brand.status === 'active' ? 'hover:bg-amber-100 text-amber-500' : 'hover:bg-green-100 text-green-500'}`}>
                      {brand.status === 'active'
                        ? <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                        : <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                      }
                    </button>
                    <button
                      onClick={() => setConfirmDel({ id: brand.id, name: brand.name })}
                      title="حذف"
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-100 text-red-400 transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                      </svg>
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <AnimatePresence>
          {selectedBrand && (
            <BrandPanel
              key={selectedBrand.id}
              brand={brands.find(b => b.id === selectedBrand.id) || selectedBrand}
              onClose={() => setSelectedBrand(null)}
              onAddUser={handleAddUser}
              onRemoveUser={handleRemoveUser}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Delete confirm */}
      <ConfirmModal
        open={!!confirmDel}
        title={`حذف براند "${confirmDel?.name}"`}
        message="سيتم حذف البراند وإلغاء ربط كل المستخدمين به. المنتجات لن تُحذف."
        confirmLabel="حذف البراند"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDel(null)}
      />
    </div>
  )
}

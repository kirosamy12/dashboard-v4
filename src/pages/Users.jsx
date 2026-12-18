import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import StatusBadge from '../components/common/StatusBadge'
import ConfirmModal from '../components/common/ConfirmModal'
import { useUsers, EMPTY_USER } from '../hooks/useUsers'
import { useBrands } from '../hooks/useBrands'
import { useToast } from '../context/ToastContext'
import { formatDate, formatRelative } from '../utils/formatters'
import { ROLES, ROLE_LABELS, PERMISSIONS, ROLE_DEFAULTS } from '../utils/constants'

const PERMISSION_GROUPS = [
  { label: 'الطلبات', keys: ['view_all_orders','update_order_status','cancel_order','export_orders','add_order_note'] },
  { label: 'المنتجات', keys: ['view_all_products','create_product','edit_any_product','delete_product','publish_product'] },
  { label: 'العملاء', keys: ['view_customers','edit_customer','block_customer','export_customers'] },
  { label: 'المخزون', keys: ['view_inventory','update_stock','import_inventory','export_inventory'] },
  { label: 'التقارير', keys: ['view_all_analytics','export_reports'] },
  { label: 'العروض', keys: ['manage_coupons','manage_banners'] },
  { label: 'الإعدادات', keys: ['view_settings','manage_settings'] },
]

const PERM_LABELS = {
  view_all_orders:'عرض كل الطلبات', update_order_status:'تعديل حالة الطلب', cancel_order:'إلغاء الطلب',
  export_orders:'تصدير الطلبات', add_order_note:'إضافة ملاحظة',
  view_all_products:'عرض المنتجات', create_product:'إضافة منتج', edit_any_product:'تعديل أي منتج',
  delete_product:'حذف منتج', publish_product:'نشر منتج',
  view_customers:'عرض العملاء', edit_customer:'تعديل عميل', block_customer:'حظر عميل', export_customers:'تصدير',
  view_inventory:'عرض المخزون', update_stock:'تعديل المخزون', import_inventory:'استيراد', export_inventory:'تصدير',
  view_all_analytics:'عرض التقارير', export_reports:'تصدير التقارير',
  manage_coupons:'إدارة الكوبونات', manage_banners:'إدارة البانرات',
  view_settings:'عرض الإعدادات', manage_settings:'تعديل الإعدادات',
}

function Avatar({ name, size = 9 }) {
  const initials = name ? name.split(' ').map(w => w[0]).slice(0, 2).join('') : '?'
  const colors = ['#18191d','#3b82f6','#8b5cf6','#16a34a','#ea580c']
  const bg = colors[name?.charCodeAt(0) % colors.length] || '#18191d'
  return (
    <div className={`w-${size} h-${size} rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0`}
      style={{ backgroundColor: bg }}>
      {initials}
    </div>
  )
}

function UserForm({ initial, onSave, onCancel }) {
  const { brands } = useBrands()
  const isEdit = !!initial?.id
  const [form, setForm] = useState(() => ({
    ...EMPTY_USER,
    ...initial,
    permissions: initial?.permissions ? [...initial.permissions] : [...ROLE_DEFAULTS.admin],
  }))
  const [step, setStep] = useState(0) // 0=basic, 1=role, 2=permissions
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }))
    if (errors[k]) setErrors(e => { const n = { ...e }; delete n[k]; return n })
  }

  const togglePerm = (p) => {
    setForm(f => ({
      ...f,
      permissions: f.permissions.includes(p) ? f.permissions.filter(x => x !== p) : [...f.permissions, p],
    }))
  }

  const applyRoleDefaults = (role) => {
    set('role', role)
    if (role === ROLES.ADMIN) set('permissions', [...ROLE_DEFAULTS.admin])
    else if (role === ROLES.BRAND) set('permissions', [...ROLE_DEFAULTS.brand])
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim())  e.name  = 'الاسم مطلوب'
    if (!form.email.trim()) e.email = 'الإيميل مطلوب'
    if (!isEdit && !form.password.trim()) e.password = 'كلمة المرور مطلوبة'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) { setStep(0); return }
    setSaving(true)
    await onSave(form, initial?.id)
    setSaving(false)
  }

  const inp = (key) => `w-full border ${errors[key] ? 'border-red-400' : 'border-gray-200'} rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all`

  const steps = ['البيانات', 'الدور', 'الصلاحيات']

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
          {steps.map((s, i) => (
            <button key={i} onClick={() => setStep(i)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${step === i ? 'bg-white shadow-sm text-neutral-900' : 'text-gray-500 hover:text-neutral-700'}`}>
              {s}
            </button>
          ))}
        </div>
        <h3 className="text-sm font-black text-neutral-900">{isEdit ? 'تعديل المستخدم' : 'مستخدم جديد'}</h3>
      </div>

      <AnimatePresence mode="wait">
        {/* Step 0: Basic info */}
        {step === 0 && (
          <motion.div key="s0" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
            className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">الاسم *</label>
                <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="محمد الأدمن" dir="rtl" className={inp('name')} />
                {errors.name && <p className="text-[10px] text-red-500 mt-0.5 text-right">{errors.name}</p>}
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">الإيميل *</label>
                <input value={form.email} onChange={e => set('email', e.target.value)} placeholder="admin@musc.com" dir="ltr" className={inp('email')} />
                {errors.email && <p className="text-[10px] text-red-500 mt-0.5 text-right">{errors.email}</p>}
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">رقم الهاتف</label>
                <input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="01xxxxxxxxx" dir="ltr" className={inp('phone')} />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">
                  {isEdit ? 'كلمة مرور جديدة (اتركها فارغة للإبقاء)' : 'كلمة المرور *'}
                </label>
                <input type="password" value={form.password} onChange={e => set('password', e.target.value)}
                  placeholder={isEdit ? 'اتركها فارغة' : '••••••••'} dir="ltr" className={inp('password')} />
                {errors.password && <p className="text-[10px] text-red-500 mt-0.5 text-right">{errors.password}</p>}
              </div>
            </div>
            {!isEdit && (
              <label className="flex items-center gap-3 justify-end cursor-pointer">
                <span className="text-sm text-neutral-700">إرسال دعوة بالإيميل</span>
                <button type="button" onClick={() => set('sendInvite', !form.sendInvite)}
                  className={`w-10 h-5 rounded-full relative transition-colors ${form.sendInvite ? 'bg-green-500' : 'bg-gray-300'}`}>
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.sendInvite ? 'right-0.5' : 'left-0.5'}`} />
                </button>
              </label>
            )}
          </motion.div>
        )}

        {/* Step 1: Role */}
        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
            className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { role: ROLES.ADMIN, label: 'Admin', desc: 'صلاحيات متوسطة، يمكن تخصيصها' },
                { role: ROLES.BRAND, label: 'Brand', desc: 'يدير منتجاته وطلباته فقط' },
              ].map(opt => (
                <button key={opt.role} type="button" onClick={() => applyRoleDefaults(opt.role)}
                  className={`p-4 rounded-2xl border-2 text-right transition-colors ${form.role === opt.role ? 'border-neutral-900 bg-neutral-50' : 'border-gray-200 hover:border-gray-400'}`}>
                  <div className="flex items-center justify-end gap-2 mb-1">
                    <span className={`text-sm font-black ${form.role === opt.role ? 'text-neutral-900' : 'text-gray-600'}`}>{opt.label}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ color: ROLE_LABELS[opt.role]?.color, backgroundColor: ROLE_LABELS[opt.role]?.bg }}>
                      {ROLE_LABELS[opt.role]?.label}
                    </span>
                  </div>
                  <p className={`text-xs ${form.role === opt.role ? 'text-gray-600' : 'text-gray-400'}`}>{opt.desc}</p>
                </button>
              ))}
            </div>
            {form.role === ROLES.BRAND && (
              <div>
                <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">البراند</label>
                <div className="relative">
                  <select value={form.brandId} onChange={e => set('brandId', e.target.value)} dir="rtl"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 appearance-none">
                    <option value="">اختر البراند</option>
                    {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Step 2: Permissions */}
        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
            className="space-y-3">
            <p className="text-xs text-gray-400 text-right">تخصيص الصلاحيات — تُضاف للصلاحيات الافتراضية للدور</p>
            {PERMISSION_GROUPS.map(group => (
              <div key={group.label} className="bg-gray-50 rounded-2xl p-3 space-y-2">
                <p className="text-xs font-black text-neutral-900 text-right">{group.label}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {group.keys.map(perm => (
                    <label key={perm} className="flex items-center gap-2 justify-end cursor-pointer group">
                      <span className={`text-[11px] transition-colors ${form.permissions.includes(perm) ? 'text-neutral-800 font-semibold' : 'text-gray-500 group-hover:text-neutral-700'}`}>
                        {PERM_LABELS[perm] || perm}
                      </span>
                      <motion.div onClick={() => togglePerm(perm)}
                        animate={form.permissions.includes(perm) ? { backgroundColor: '#18191d', borderColor: '#18191d' } : { backgroundColor: '#fff', borderColor: '#d1d5db' }}
                        className="w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors">
                        {form.permissions.includes(perm) && (
                          <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                          </svg>
                        )}
                      </motion.div>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nav + Save */}
      <div className="flex items-center justify-between pt-1 border-t border-gray-100">
        <div className="flex items-center gap-2">
          {step < 2 ? (
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={() => setStep(s => s + 1)}
              className="text-xs font-bold bg-[#18191d] text-white px-4 py-2 rounded-xl hover:bg-black transition-colors">
              التالي →
            </motion.button>
          ) : (
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={handleSave} disabled={saving}
              className="text-xs font-bold bg-[#18191d] text-white px-4 py-2 rounded-xl hover:bg-black disabled:opacity-60 transition-colors flex items-center gap-2">
              {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />جاري...</> : (isEdit ? 'حفظ التعديلات' : 'إنشاء المستخدم')}
            </motion.button>
          )}
          {step > 0 && (
            <button onClick={() => setStep(s => s - 1)} className="text-xs font-semibold text-gray-500 hover:text-neutral-900 px-3 py-2 transition-colors">
              ← السابق
            </button>
          )}
        </div>
        <button onClick={onCancel} className="text-xs font-semibold text-gray-400 hover:text-neutral-900 border border-gray-200 px-3 py-2 rounded-xl transition-colors">
          إلغاء
        </button>
      </div>
    </div>
  )
}

export default function Users() {
  const toast = useToast()
  const { users, saveUser, toggleStatus, resetPassword, deleteUser } = useUsers()

  const [showForm,   setShowForm]   = useState(false)
  const [editUser,   setEditUser]   = useState(null)
  const [confirmDel, setConfirmDel] = useState(null)
  const [deleting,   setDeleting]   = useState(false)
  const [resetResult, setResetResult] = useState(null)

  const handleSave = async (data, id) => {
    await saveUser(data, id)
    toast.success(id ? 'تم تحديث المستخدم' : 'تم إنشاء المستخدم')
    setShowForm(false)
    setEditUser(null)
  }

  const handleDelete = async () => {
    setDeleting(true)
    await deleteUser(confirmDel.id)
    toast.success('تم حذف المستخدم')
    setConfirmDel(null)
    setDeleting(false)
  }

  const handleResetPassword = async (id, name) => {
    const tmp = await resetPassword(id)
    setResetResult({ name, password: tmp })
    toast.success('تم إعادة تعيين كلمة المرور')
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={() => { setEditUser(null); setShowForm(true) }}
          className="inline-flex items-center gap-2 bg-[#18191d] text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-black transition-colors">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
          مستخدم جديد
        </motion.button>
        <h1 className="text-2xl font-black text-neutral-900">المستخدمين</h1>
      </motion.div>

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <UserForm initial={editUser || {}} onSave={handleSave}
              onCancel={() => { setShowForm(false); setEditUser(null) }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset password result */}
      <AnimatePresence>
        {resetResult && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="bg-green-50 border border-green-200 rounded-2xl px-5 py-4 flex items-center justify-between">
            <button onClick={() => setResetResult(null)} className="text-green-500 hover:text-green-700 font-bold text-sm">✕</button>
            <div className="text-right">
              <p className="text-xs font-bold text-green-800">كلمة المرور المؤقتة لـ {resetResult.name}</p>
              <p className="text-sm font-black font-mono text-green-900 mt-0.5">{resetResult.password}</p>
              <p className="text-[10px] text-green-600 mt-0.5">يجب تغييرها عند أول دخول</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Users table */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Header row */}
        <div className="grid text-right border-b border-gray-100 bg-gray-50/80 py-2.5 px-4 text-[10px] font-bold text-gray-500"
          style={{ gridTemplateColumns: '2fr 1.5fr 1fr 1fr 1fr 1fr 1.5fr' }}>
          {['المستخدم', 'الإيميل', 'الدور', 'البراند', 'آخر دخول', 'الحالة', 'الإجراءات'].map(h => <span key={h}>{h}</span>)}
        </div>

        {users.map((user, i) => {
          const roleCfg = ROLE_LABELS[user.role]
          const isSuperAdmin = user.role === ROLES.SUPER_ADMIN
          return (
            <motion.div key={user.id}
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className="grid text-right px-4 py-3.5 border-b border-gray-50 last:border-0 hover:bg-gray-50/60 transition-colors items-center"
              style={{ gridTemplateColumns: '2fr 1.5fr 1fr 1fr 1fr 1fr 1.5fr' }}>
              {/* User */}
              <div className="flex items-center gap-3 justify-end">
                <div className="text-right">
                  <p className="text-xs font-bold text-neutral-900">{user.name}</p>
                  <p className="text-[10px] text-gray-400">{user.phone}</p>
                </div>
                <Avatar name={user.name} size={8} />
              </div>
              {/* Email */}
              <span className="text-[11px] text-gray-500 truncate">{user.email}</span>
              {/* Role */}
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ color: roleCfg?.color, backgroundColor: roleCfg?.bg }}>
                {roleCfg?.label}
              </span>
              <span className="text-[11px] text-gray-500 truncate">{user.brandId ? `Brand #${user.brandId.slice(0,8)}` : '—'}</span>
              {/* Last login */}
              <span className="text-[11px] text-gray-400">{user.lastLogin ? formatRelative(user.lastLogin) : '—'}</span>
              {/* Status */}
              <StatusBadge status={user.status} />
              {/* Actions */}
              <div className="flex items-center gap-1.5 justify-end">
                {!isSuperAdmin && (
                  <>
                    <button onClick={() => { setEditUser(user); setShowForm(true) }}
                      title="تعديل"
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-100 text-gray-400 hover:text-neutral-900 transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                    </button>
                    <button onClick={() => { toggleStatus(user.id, user.status); toast.info(user.status === 'active' ? 'تم تعطيل الحساب' : 'تم تفعيل الحساب') }}
                      title={user.status === 'active' ? 'تعطيل' : 'تفعيل'}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${user.status === 'active' ? 'hover:bg-amber-100 text-amber-500' : 'hover:bg-green-100 text-green-500'}`}>
                      {user.status === 'active'
                        ? <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                        : <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                      }
                    </button>
                    <button onClick={() => handleResetPassword(user.id, user.name)}
                      title="إعادة تعيين كلمة المرور"
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-blue-100 text-blue-400 transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                    </button>
                    <button onClick={() => setConfirmDel({ id: user.id, name: user.name })}
                      title="حذف"
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-100 text-red-400 transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                    </button>
                  </>
                )}
                {isSuperAdmin && <span className="text-[10px] text-gray-400">محمي</span>}
              </div>
            </motion.div>
          )
        })}
      </motion.div>

      <ConfirmModal open={!!confirmDel} title={`حذف "${confirmDel?.name}"`}
        message="هذا الإجراء لا يمكن التراجع عنه. سيتم حذف المستخدم نهائياً."
        confirmLabel="حذف" variant="danger" loading={deleting}
        onConfirm={handleDelete} onCancel={() => setConfirmDel(null)} />
    </div>
  )
}

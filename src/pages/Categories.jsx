import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ConfirmModal from '../components/common/ConfirmModal'
import { useToast } from '../context/ToastContext'
import { slugify } from '../utils/formatters'
import api from '../lib/api'

const EMPTY_FORM = { nameAr: '', slug: '', parentId: '', isVisible: true }

function CategoryNode({ cat, children, onEdit, onDelete, onToggleVisible, depth = 0 }) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = children?.length > 0

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        className={`flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-50 transition-colors group ${depth > 0 ? 'mr-6 border-r-2 border-gray-100' : ''}`}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0 text-right">
          <div className="flex items-center gap-2 justify-end flex-1 min-w-0">
            <span className={`text-sm font-semibold truncate ${!cat.isVisible ? 'text-gray-400 line-through' : 'text-neutral-900'}`}>
              {cat.nameAr}
            </span>
            {depth === 0 && (
              <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">رئيسي</span>
            )}
          </div>
          <span className="text-[10px] font-mono text-gray-400 shrink-0">{cat.slug}</span>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button onClick={() => onToggleVisible(cat)}
            title={cat.isVisible ? 'إخفاء' : 'إظهار'}
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${cat.isVisible ? 'hover:bg-gray-200 text-green-600' : 'hover:bg-gray-200 text-gray-400'}`}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {cat.isVisible
                ? <><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></>
                : <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/>}
            </svg>
          </button>
          <button onClick={() => onEdit(cat)}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-200 text-gray-500 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
          </button>
          <button onClick={() => onDelete(cat)}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-100 text-red-400 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
          </button>
        </div>

        {hasChildren && (
          <button onClick={() => setExpanded(!expanded)} className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-gray-200 text-gray-400 transition-colors shrink-0">
            <motion.svg animate={{ rotate: expanded ? 0 : -90 }} transition={{ duration: 0.2 }} className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
            </motion.svg>
          </button>
        )}
      </motion.div>

      <AnimatePresence>
        {expanded && hasChildren && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
            {children.map(child => (
              <CategoryNode key={child.id} cat={child} children={[]}
                onEdit={onEdit} onDelete={onDelete} onToggleVisible={onToggleVisible} depth={depth + 1} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function Categories() {
  const toast = useToast()

  const [categories, setCategories] = useState([])
  const [loading,    setLoading]    = useState(true)
  const [saving,     setSaving]     = useState(false)
  const [form,       setForm]       = useState(EMPTY_FORM)
  const [editId,     setEditId]     = useState(null)
  const [showForm,   setShowForm]   = useState(false)
  const [confirmDel, setConfirmDel] = useState(null)
  const [deleting,   setDeleting]   = useState(false)

  const fetchCategories = async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/categories')
      // الـ response هو tree: [{ ...root, children: [...] }]
      // نحوّله لـ flat list
      const flat = []
      ;(res.data || []).forEach(root => {
        flat.push({ ...root, parentId: null })
        ;(root.children || []).forEach(child => flat.push({ ...child, parentId: root.id }))
      })
      setCategories(flat)
    } catch (err) {
      toast.error('فشل تحميل الأقسام')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchCategories() }, [])

  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const roots       = categories.filter(c => !c.parentId).sort((a, b) => a.order - b.order)
  const getChildren = (id) => categories.filter(c => c.parentId === id).sort((a, b) => a.order - b.order)
  const rootCats    = categories.filter(c => !c.parentId)

  const handleEdit = (cat) => {
    setForm({ nameAr: cat.nameAr, slug: cat.slug, parentId: cat.parentId || '', isVisible: cat.isVisible })
    setEditId(cat.id)
    setShowForm(true)
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await api.delete(`/admin/categories/${confirmDel.id}`)
      toast.success('تم حذف القسم')
      fetchCategories()
    } catch (err) {
      toast.error(err.message || 'فشل الحذف')
    } finally {
      setConfirmDel(null)
      setDeleting(false)
    }
  }

  const handleToggleVisible = async (cat) => {
    try {
      await api.put(`/admin/categories/${cat.id}`, { isVisible: !cat.isVisible })
      setCategories(prev => prev.map(c => c.id === cat.id ? { ...c, isVisible: !c.isVisible } : c))
    } catch (err) {
      toast.error('فشل تحديث الظهور')
    }
  }

  const handleSave = async () => {
    if (!form.nameAr.trim()) { toast.error('اسم القسم مطلوب'); return }
    setSaving(true)
    try {
      const payload = {
        nameAr:    form.nameAr,
        slug:      form.slug || slugify(form.nameAr),
        parentId:  form.parentId || null,
        isVisible: form.isVisible,
      }
      if (editId) {
        await api.put(`/admin/categories/${editId}`, payload)
        toast.success('تم تعديل القسم')
      } else {
        await api.post('/admin/categories', payload)
        toast.success('تم إضافة القسم')
      }
      setForm(EMPTY_FORM)
      setEditId(null)
      setShowForm(false)
      fetchCategories()
    } catch (err) {
      toast.error(err.message || 'فشل الحفظ')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={() => { setForm(EMPTY_FORM); setEditId(null); setShowForm(true) }}
          className="inline-flex items-center gap-2 bg-[#18191d] text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-black transition-colors">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
          إضافة قسم
        </motion.button>
        <h1 className="text-2xl font-black text-neutral-900">الأقسام</h1>
      </motion.div>

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
            <h3 className="text-sm font-black text-neutral-900 text-right">{editId ? 'تعديل القسم' : 'قسم جديد'}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">اسم القسم *</label>
                <input value={form.nameAr} onChange={e => { setF('nameAr', e.target.value); setF('slug', slugify(e.target.value)) }}
                  placeholder="مثال: تلفزيونات" dir="rtl"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white" />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">القسم الأب</label>
                <div className="relative">
                  <select value={form.parentId} onChange={e => setF('parentId', e.target.value)} dir="rtl"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 appearance-none">
                    <option value="">قسم رئيسي</option>
                    {rootCats.map(c => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
                  </select>
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">الـ Slug</label>
                <input value={form.slug} onChange={e => setF('slug', e.target.value)} placeholder="category-slug" dir="ltr"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
              </div>
              <div className="flex items-center justify-end gap-3 self-end pb-2.5">
                <span className="text-sm text-neutral-700">مرئي للعملاء</span>
                <button type="button" onClick={() => setF('isVisible', !form.isVisible)}
                  className={`w-10 h-5 rounded-full relative transition-colors ${form.isVisible ? 'bg-green-500' : 'bg-gray-300'}`}>
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.isVisible ? 'right-0.5' : 'left-0.5'}`} />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3 justify-end pt-1">
              <button onClick={() => { setShowForm(false); setForm(EMPTY_FORM); setEditId(null) }}
                className="text-xs font-semibold text-gray-500 hover:text-neutral-900 border border-gray-200 px-3 py-2 rounded-xl transition-colors">
                إلغاء
              </button>
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={handleSave} disabled={saving}
                className="text-xs font-bold bg-[#18191d] text-white px-4 py-2 rounded-xl hover:bg-black transition-colors disabled:opacity-60 flex items-center gap-2">
                {saving && <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                {editId ? 'حفظ التعديلات' : 'إضافة القسم'}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tree */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 divide-y divide-gray-50">
        {loading ? (
          <div className="text-center py-10 text-gray-400 text-sm">جاري التحميل...</div>
        ) : roots.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-3xl mb-2">🗂️</p>
            <p className="text-sm font-semibold">لا توجد أقسام</p>
            <p className="text-xs mt-1">اضغط "إضافة قسم" لإنشاء أول قسم</p>
          </div>
        ) : (
          roots.map(root => (
            <CategoryNode key={root.id} cat={root} children={getChildren(root.id)}
              onEdit={handleEdit} onDelete={setConfirmDel} onToggleVisible={handleToggleVisible} depth={0} />
          ))
        )}
      </motion.div>

      <ConfirmModal open={!!confirmDel}
        title={`حذف "${confirmDel?.nameAr}"`}
        message="سيتم حذف هذا القسم وجميع أقسامه الفرعية. لا يمكن التراجع."
        confirmLabel="حذف" variant="danger" loading={deleting}
        onConfirm={handleDelete} onCancel={() => setConfirmDel(null)} />
    </div>
  )
}

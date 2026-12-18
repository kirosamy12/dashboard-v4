import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import ImageUpload from '../../components/common/ImageUpload'
import RichTextEditor from '../../components/common/RichTextEditor'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useProducts, useCategoriesAndBrands } from '../../hooks/useProducts'
import { useToast } from '../../context/ToastContext'
import { slugify } from '../../utils/formatters'

const TABS = [
  { id: 'info',     label: 'المعلومات' },
  { id: 'images',   label: 'الصور' },
  { id: 'pricing',  label: 'التسعير' },
  { id: 'stock',    label: 'المخزون' },
  { id: 'variants', label: 'Variants' },
  { id: 'shipping', label: 'الشحن' },
  { id: 'seo',      label: 'SEO' },
  { id: 'settings', label: 'الإعدادات' },
]

const EMPTY = {
  nameAr: '', nameEn: '', slug: '', description: '',
  categoryId: '', brandId: '',
  images: [], mainImage: '',
  price: '', oldPrice: '', taxIncluded: true,
  sku: '', stock: '', stockThreshold: '5', trackStock: true,
  variants: [],
  weight: '', dimensions: { l: '', w: '', h: '' },
  freeShipping: false, deliveryTime: '2-3 أيام عمل',
  metaTitle: '', metaDesc: '',
  status: 'draft', publishAt: '', related: [],
}

function FieldRow({ label, children, hint, required }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-bold text-neutral-700 text-right flex items-center gap-1 justify-end">
        {required && <span className="text-red-500">*</span>}
        {label}
      </label>
      {children}
      {hint && <p className="text-[10px] text-gray-400 text-right">{hint}</p>}
    </div>
  )
}

function Input({ value, onChange, placeholder, dir = 'rtl', type = 'text' }) {
  return (
    <input type={type} value={value ?? ''} onChange={e => onChange(e.target.value)}
      placeholder={placeholder} dir={dir}
      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all bg-white" />
  )
}

export default function ProductForm() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const toast    = useToast()
  const isNew    = !id || id === 'new'

  const { getProduct, saveProduct, deleteProduct, uploadImage, addProductImages } = useProducts()
  const { categories, brands }                     = useCategoriesAndBrands()

  // ── State (all hooks before any early return) ─────────────────────────────
  const [form,        setForm]        = useState({ ...EMPTY, sku: `SKU-${Date.now()}` })
  const [formLoading, setFormLoading] = useState(!isNew)
  const [activeTab,   setActiveTab]   = useState('info')
  const [saving,      setSaving]      = useState(false)
  const [errors,      setErrors]      = useState({})
  const [confirmDel,  setConfirmDel]  = useState(false)

  // ── Helpers ───────────────────────────────────────────────────────────────
  const set = (key, val) => {
    setForm(f => ({ ...f, [key]: val }))
    if (errors[key]) setErrors(e => { const n = { ...e }; delete n[key]; return n })
  }

  // ── Load product when editing ─────────────────────────────────────────────
  useEffect(() => {
    if (isNew || !id) return
    setFormLoading(true)
    getProduct(id)
      .then(p => {
        if (p) setForm({
          ...EMPTY, ...p,
          price:          String(p.price          ?? ''),
          oldPrice:       String(p.oldPrice        ?? ''),
          stock:          String(p.stock           ?? '0'),
          stockThreshold: String(p.stockThreshold  ?? '5'),
          weight:         String(p.weight          ?? ''),
          variants:       p.variantGroups          ?? [],
          dimensions:     { l: String(p.dimL ?? ''), w: String(p.dimW ?? ''), h: String(p.dimH ?? '') },
          // حوّل الصور للشكل المطلوب من ImageUpload
          images: (p.images || []).map(img => ({
            id:     img.id,
            url:    img.url,
            order:  img.order ?? 0,
            isMain: img.isMain ?? false,
            publicId: img.publicId,
            uploaded: true,   // علامة إن الصورة موجودة على Cloudinary مسبقاً
          })),
          mainImage: (p.images || []).find(i => i.isMain)?.url || p.images?.[0]?.url || '',
        })
      })
      .catch(() => toast.error('فشل تحميل المنتج'))
      .finally(() => setFormLoading(false))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auto-slug ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isNew && form.nameAr) {
      set('slug', slugify(form.nameAr))
      if (!form.metaTitle) set('metaTitle', form.nameAr)
    }
  }, [form.nameAr]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Computed ──────────────────────────────────────────────────────────────
  const discountPct = form.oldPrice && form.price
    ? Math.round((1 - Number(form.price) / Number(form.oldPrice)) * 100)
    : 0

  const inputCls = (key) =>
    `w-full border ${errors[key] ? 'border-red-400 ring-1 ring-red-200' : 'border-gray-200'} rounded-xl px-3 py-2.5 text-sm text-right placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all bg-white`

  // ── Variants helpers ──────────────────────────────────────────────────────
  const addVariantGroup    = () => set('variants', [...(form.variants || []), { id: `vg-${Date.now()}`, name: '', values: [] }])
  const removeVariantGroup = (gid) => set('variants', form.variants.filter(g => g.id !== gid))
  const updateGroupName    = (gid, name) => set('variants', form.variants.map(g => g.id === gid ? { ...g, name } : g))
  const addVariantValue    = (gid) => set('variants', form.variants.map(g =>
    g.id === gid ? { ...g, values: [...g.values, { id: `v-${Date.now()}`, label: '', hex: '', price: '', stock: '', sku: '' }] } : g
  ))
  const removeVariantValue  = (gid, vid) => set('variants', form.variants.map(g =>
    g.id === gid ? { ...g, values: g.values.filter(v => v.id !== vid) } : g
  ))
  const updateVariantValue  = (gid, vid, key, val) => set('variants', form.variants.map(g =>
    g.id === gid ? { ...g, values: g.values.map(v => v.id === vid ? { ...v, [key]: val } : v) } : g
  ))

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = () => {
    const e = {}
    if (!form.nameAr?.trim())    e.nameAr     = 'الاسم بالعربي مطلوب'
    if (!form.categoryId)        e.categoryId = 'الفئة مطلوبة'
    if (!form.price || isNaN(Number(form.price)) || Number(form.price) <= 0) e.price = 'السعر يجب أن يكون أكبر من صفر'
    if (!form.sku?.trim())       e.sku        = 'SKU مطلوب'
    if (form.stock === '' || isNaN(Number(form.stock))) e.stock = 'الكمية مطلوبة'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async (asDraft = false) => {
    if (!asDraft && !validate()) {
      setActiveTab('info')
      toast.error('يرجى مراجعة الحقول المطلوبة')
      return
    }
    setSaving(true)
    try {
      // 1. ارفع الصور الجديدة على Cloudinary
      const uploadedImages = await Promise.all(
        (form.images || []).map(async (img) => {
          if (img.uploaded || !img.file) {
            // صورة موجودة مسبقاً على Cloudinary
            return { url: img.url, urlThumb: img.urlThumb || img.url, publicId: img.publicId, isMain: img.isMain, order: img.order }
          }
          // صورة جديدة — ارفعها
          const result = await uploadImage(img.file, 'products')
          return { url: result.url, urlThumb: result.urlThumb, publicId: result.publicId, isMain: img.isMain, order: img.order }
        })
      )

      // 2. احفظ المنتج (بدون images في الـ payload)
      const payload = {
        ...form,
        status:         asDraft ? 'DRAFT' : (form.status === 'draft' ? 'ACTIVE' : form.status.toUpperCase()),
        price:          Number(form.price),
        oldPrice:       form.oldPrice ? Number(form.oldPrice) : null,
        stock:          Number(form.stock),
        stockThreshold: Number(form.stockThreshold),
        weight:         form.weight ? Number(form.weight) : null,
        dimL:           form.dimensions?.l ? Number(form.dimensions.l) : null,
        dimW:           form.dimensions?.w ? Number(form.dimensions.w) : null,
        dimH:           form.dimensions?.h ? Number(form.dimensions.h) : null,
      }
      await saveProduct(payload, isNew ? null : id)

      // 3. لو فيه صور جديدة — ارفعها على المنتج
      const newImages = uploadedImages.filter((img, i) => form.images[i] && !form.images[i].uploaded && form.images[i].file)
      if (newImages.length > 0 && !isNew) {
        await addProductImages(id, newImages)
      }

      toast.success(isNew ? 'تم إضافة المنتج بنجاح' : 'تم تحديث المنتج')
      navigate('/products')
    } catch (err) {
      toast.error(err.message || 'حدث خطأ أثناء الحفظ')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    try {
      await deleteProduct(id)
      toast.success('تم حذف المنتج')
      navigate('/products')
    } catch (err) {
      toast.error(err.message || 'فشل الحذف')
    }
  }

  // ── Loading state ─────────────────────────────────────────────────────────
  if (formLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-3">
          <span className="w-8 h-8 border-2 border-gray-300 border-t-neutral-900 rounded-full animate-spin inline-block" />
          <p className="text-sm text-gray-400">جاري تحميل المنتج...</p>
        </div>
      </div>
    )
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          {!isNew && (
            <button onClick={() => setConfirmDel(true)}
              className="text-xs font-semibold text-red-500 hover:text-red-700 border border-red-200 hover:border-red-300 px-3 py-2 rounded-xl transition-colors">
              حذف المنتج
            </button>
          )}
          <button onClick={() => handleSave(true)} disabled={saving}
            className="text-xs font-semibold border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50 disabled:opacity-50 transition-colors text-gray-600">
            حفظ كمسودة
          </button>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            onClick={() => handleSave(false)} disabled={saving}
            className="inline-flex items-center gap-2 bg-[#18191d] text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-black disabled:opacity-60 transition-colors">
            {saving
              ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />جاري الحفظ...</>
              : isNew ? 'نشر المنتج' : 'حفظ التعديلات'
            }
          </motion.button>
          <button onClick={() => navigate('/products')}
            className="text-xs text-gray-500 hover:text-neutral-900 font-semibold flex items-center gap-1 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/>
            </svg>
            العودة
          </button>
        </div>
        <h1 className="text-2xl font-black text-neutral-900">
          {isNew ? 'إضافة منتج جديد' : 'تعديل المنتج'}
        </h1>
      </motion.div>

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`shrink-0 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap relative
              ${activeTab === tab.id ? 'bg-[#18191d] text-white' : 'bg-white border border-gray-200 text-gray-500 hover:border-gray-400'}`}>
            {tab.label}
            {tab.id === 'info'    && (errors.nameAr || errors.categoryId) && <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />}
            {tab.id === 'pricing' && errors.price                          && <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />}
            {tab.id === 'stock'   && (errors.sku || errors.stock)          && <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div key={activeTab}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">

          {/* Info */}
          {activeTab === 'info' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldRow label="الاسم بالعربي" required>
                  <input value={form.nameAr ?? ''} onChange={e => set('nameAr', e.target.value)}
                    placeholder="مثال: تلفزيون LG OLED" dir="rtl" className={inputCls('nameAr')} />
                  {errors.nameAr && <p className="text-[10px] text-red-500">{errors.nameAr}</p>}
                </FieldRow>
                <FieldRow label="الاسم بالإنجليزي">
                  <Input value={form.nameEn ?? ''} onChange={v => set('nameEn', v)} placeholder="LG OLED TV" dir="ltr" />
                </FieldRow>
              </div>
              <FieldRow label="الوصف" hint="يدعم التنسيق النصي">
                <RichTextEditor value={form.description ?? ''} onChange={v => set('description', v)} placeholder="اكتب وصف المنتج..." />
              </FieldRow>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldRow label="الفئة" required>
                  <div className="relative">
                    <select value={form.categoryId ?? ''} onChange={e => set('categoryId', e.target.value)}
                      dir="rtl" className={`${inputCls('categoryId')} appearance-none`}>
                      <option value="">اختر الفئة</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                  </div>
                  {errors.categoryId && <p className="text-[10px] text-red-500">{errors.categoryId}</p>}
                </FieldRow>
                <FieldRow label="البراند">
                  <div className="relative">
                    <select value={form.brandId ?? ''} onChange={e => set('brandId', e.target.value)}
                      dir="rtl" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 appearance-none">
                      <option value="">اختر البراند</option>
                      {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                  </div>
                </FieldRow>
              </div>
            </>
          )}

          {/* Images */}
          {activeTab === 'images' && (
            <FieldRow label="صور المنتج" hint="أول صورة ستكون الرئيسية">
              <ImageUpload value={form.images} onChange={v => set('images', v)}
                maxFiles={10} onMainChange={v => set('mainImage', v)} mainImage={form.mainImage} />
            </FieldRow>
          )}

          {/* Pricing */}
          {activeTab === 'pricing' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldRow label="السعر الأساسي (جم)" required>
                  <input type="number" value={form.price ?? ''} onChange={e => set('price', e.target.value)}
                    placeholder="0.00" dir="ltr" className={inputCls('price')} />
                  {errors.price && <p className="text-[10px] text-red-500">{errors.price}</p>}
                </FieldRow>
                <FieldRow label="السعر قبل الخصم (جم)" hint="اتركه فارغاً إن لم يكن هناك خصم">
                  <input type="number" value={form.oldPrice ?? ''} onChange={e => set('oldPrice', e.target.value)}
                    placeholder="0.00" dir="ltr"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all bg-white" />
                </FieldRow>
              </div>
              {discountPct > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-right">
                  <p className="text-sm font-bold text-green-700">نسبة الخصم: {discountPct}%</p>
                  <p className="text-xs text-green-600">العميل يوفر {Number(form.oldPrice) - Number(form.price)} جم</p>
                </div>
              )}
              <div className="flex items-center gap-3 justify-end">
                <span className="text-sm text-neutral-700">السعر شامل الضريبة</span>
                <button type="button" onClick={() => set('taxIncluded', !form.taxIncluded)}
                  className={`w-10 h-5 rounded-full relative transition-colors ${form.taxIncluded ? 'bg-neutral-900' : 'bg-gray-300'}`}>
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.taxIncluded ? 'right-0.5' : 'left-0.5'}`} />
                </button>
              </div>
            </>
          )}

          {/* Stock */}
          {activeTab === 'stock' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldRow label="SKU" required hint="كود تعريفي فريد للمنتج">
                  <input value={form.sku ?? ''} onChange={e => set('sku', e.target.value)}
                    placeholder="SKU-0001" dir="ltr" className={inputCls('sku')} />
                  {errors.sku && <p className="text-[10px] text-red-500">{errors.sku}</p>}
                </FieldRow>
                <FieldRow label="الكمية الحالية" required>
                  <input type="number" value={form.stock ?? ''} onChange={e => set('stock', e.target.value)}
                    placeholder="0" dir="ltr" className={inputCls('stock')} />
                  {errors.stock && <p className="text-[10px] text-red-500">{errors.stock}</p>}
                </FieldRow>
                <FieldRow label="حد التنبيه" hint="تنبيه عند الوصول لهذه الكمية">
                  <input type="number" value={form.stockThreshold ?? ''} onChange={e => set('stockThreshold', e.target.value)}
                    placeholder="5" dir="ltr"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white" />
                </FieldRow>
              </div>
              <div className="flex items-center gap-3 justify-end">
                <span className="text-sm text-neutral-700">تتبع المخزون</span>
                <button type="button" onClick={() => set('trackStock', !form.trackStock)}
                  className={`w-10 h-5 rounded-full relative transition-colors ${form.trackStock ? 'bg-neutral-900' : 'bg-gray-300'}`}>
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.trackStock ? 'right-0.5' : 'left-0.5'}`} />
                </button>
              </div>
            </>
          )}

          {/* Variants */}
          {activeTab === 'variants' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button onClick={addVariantGroup}
                  className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#18191d] text-white px-3.5 py-2 rounded-xl hover:bg-black transition-colors">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
                  إضافة مجموعة
                </button>
                <p className="text-xs text-gray-500">مثال: اللون، الحجم</p>
              </div>
              {(form.variants || []).length === 0 ? (
                <div className="text-center py-10 text-gray-400">
                  <p className="text-3xl mb-2">🎨</p>
                  <p className="text-sm font-semibold">لا توجد variants</p>
                </div>
              ) : (
                (form.variants || []).map(group => (
                  <div key={group.id} className="border border-gray-100 rounded-2xl p-4 space-y-3 bg-gray-50/50">
                    <div className="flex items-center gap-3">
                      <button onClick={() => removeVariantGroup(group.id)} className="text-red-400 hover:text-red-600">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
                      </button>
                      <input value={group.name ?? ''} onChange={e => updateGroupName(group.id, e.target.value)}
                        placeholder="اسم المجموعة (مثال: اللون)" dir="rtl"
                        className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
                    </div>
                    <div className="space-y-2">
                      {(group.values || []).map(val => (
                        <div key={val.id} className="grid grid-cols-5 gap-2 items-center">
                          <button onClick={() => removeVariantValue(group.id, val.id)} className="text-red-400 hover:text-red-600 col-span-1 flex justify-center">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
                          </button>
                          <input value={val.label ?? ''} onChange={e => updateVariantValue(group.id, val.id, 'label', e.target.value)}
                            placeholder="القيمة" dir="rtl"
                            className="col-span-2 border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
                          <input type="number" value={val.stock ?? ''} onChange={e => updateVariantValue(group.id, val.id, 'stock', e.target.value)}
                            placeholder="الكمية" dir="ltr"
                            className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
                          <input value={val.sku ?? ''} onChange={e => updateVariantValue(group.id, val.id, 'sku', e.target.value)}
                            placeholder="SKU" dir="ltr"
                            className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
                        </div>
                      ))}
                      <button onClick={() => addVariantValue(group.id)}
                        className="text-xs text-blue-500 hover:text-blue-700 font-semibold flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
                        إضافة قيمة
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Shipping */}
          {activeTab === 'shipping' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldRow label="الوزن (kg)">
                  <input type="number" value={form.weight ?? ''} onChange={e => set('weight', e.target.value)}
                    placeholder="0.0" dir="ltr"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
                </FieldRow>
                <FieldRow label="وقت التوصيل">
                  <Input value={form.deliveryTime ?? ''} onChange={v => set('deliveryTime', v)} placeholder="2-3 أيام عمل" />
                </FieldRow>
              </div>
              <FieldRow label="الأبعاد (cm)" hint="طول × عرض × ارتفاع">
                <div className="grid grid-cols-3 gap-3">
                  {['l', 'w', 'h'].map(dim => (
                    <input key={dim} type="number"
                      value={form.dimensions?.[dim] ?? ''}
                      placeholder={{ l: 'الطول', w: 'العرض', h: 'الارتفاع' }[dim]} dir="rtl"
                      onChange={e => set('dimensions', { ...form.dimensions, [dim]: e.target.value })}
                      className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
                  ))}
                </div>
              </FieldRow>
              <div className="flex items-center gap-3 justify-end">
                <span className="text-sm text-neutral-700">شحن مجاني</span>
                <button type="button" onClick={() => set('freeShipping', !form.freeShipping)}
                  className={`w-10 h-5 rounded-full relative transition-colors ${form.freeShipping ? 'bg-green-500' : 'bg-gray-300'}`}>
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.freeShipping ? 'right-0.5' : 'left-0.5'}`} />
                </button>
              </div>
            </>
          )}

          {/* SEO */}
          {activeTab === 'seo' && (
            <>
              <FieldRow label="Meta Title" hint={`${(form.metaTitle || '').length}/60 حرف`}>
                <Input value={form.metaTitle ?? ''} onChange={v => set('metaTitle', v)} placeholder="عنوان محركات البحث" />
              </FieldRow>
              <FieldRow label="Meta Description" hint={`${(form.metaDesc || '').length}/160 حرف`}>
                <textarea value={form.metaDesc ?? ''} onChange={e => set('metaDesc', e.target.value)}
                  rows={3} dir="rtl" placeholder="وصف محركات البحث..."
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right resize-none focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white" />
              </FieldRow>
              <FieldRow label="الـ Slug" hint="يُستخدم في رابط المنتج">
                <Input value={form.slug ?? ''} onChange={v => set('slug', v)} placeholder="product-name" dir="ltr" />
              </FieldRow>
              {(form.metaTitle || form.nameAr) && (
                <div className="border border-gray-200 rounded-xl p-4 space-y-1 bg-gray-50/50">
                  <p className="text-[10px] text-gray-400 text-right">معاينة Google</p>
                  <p className="text-sm font-semibold text-blue-700 truncate">{form.metaTitle || form.nameAr}</p>
                  <p className="text-[11px] text-green-700">musc-store.com/product/{form.slug || 'product'}</p>
                  <p className="text-[11px] text-gray-500 leading-relaxed line-clamp-2">{form.metaDesc || 'لا يوجد وصف'}</p>
                </div>
              )}
            </>
          )}

          {/* Settings */}
          {activeTab === 'settings' && (
            <>
              <FieldRow label="حالة المنتج">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { val: 'active', label: 'نشط',    desc: 'ظاهر للعملاء' },
                    { val: 'hidden', label: 'مخفي',   desc: 'غير ظاهر' },
                    { val: 'draft',  label: 'مسودة',  desc: 'قيد التحرير' },
                  ].map(s => (
                    <button key={s.val} type="button" onClick={() => set('status', s.val)}
                      className={`p-3 rounded-xl border-2 text-center transition-colors
                        ${(form.status || '').toLowerCase() === s.val
                          ? 'border-neutral-900 bg-neutral-900/5'
                          : 'border-gray-200 hover:border-gray-400'}`}>
                      <p className={`text-xs font-bold ${(form.status || '').toLowerCase() === s.val ? 'text-neutral-900' : 'text-gray-600'}`}>{s.label}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{s.desc}</p>
                    </button>
                  ))}
                </div>
              </FieldRow>
              <FieldRow label="تاريخ النشر" hint="اتركه فارغاً للنشر الفوري">
                <input type="datetime-local" value={form.publishAt ?? ''} onChange={e => set('publishAt', e.target.value)}
                  dir="ltr"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
              </FieldRow>
            </>
          )}

        </motion.div>
      </AnimatePresence>

      <ConfirmModal
        open={confirmDel}
        title="حذف المنتج"
        message={`هل تريد حذف "${form.nameAr}"؟ لا يمكن التراجع.`}
        confirmLabel="حذف" variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDel(false)}
      />
    </div>
  )
}

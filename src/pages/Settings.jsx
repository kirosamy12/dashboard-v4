import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useToast } from '../context/ToastContext'
import api from '../lib/api'

const SETTINGS_TABS = [
  { id: 'general',     label: 'عام',      icon: '🏪' },
  { id: 'shipping',    label: 'الشحن',    icon: '🚚' },
  { id: 'payment',     label: 'الدفع',    icon: '💳' },
  { id: 'email',       label: 'الإيميل',  icon: '📧' },
  { id: 'seo',         label: 'SEO',      icon: '🔍' },
  { id: 'maintenance', label: 'الصيانة',  icon: '🔧' },
]

const GOVS = ['القاهرة','الجيزة','الإسكندرية','المنصورة','طنطا','أسيوط','الأقصر','أسوان','بورسعيد','السويس','الإسماعيلية','سوهاج','الدقهلية','الشرقية','المنوفية']

const DEFAULT_SETTINGS = {
  general:     { name: '', description: '', currency: 'EGP', language: 'ar', timezone: 'Africa/Cairo', email: '', phone: '' },
  shipping:    { defaultCost: 50, freeShippingMin: 2000, defaultDeliveryTime: '2-3 أيام عمل', zones: [] },
  payment:     { cash: true, card: false, wallet: false, instalment: false, paymobKey: '' },
  email:       { smtpHost: '', smtpPort: '587', smtpUser: '', smtpPass: '', fromName: 'Musc Store' },
  seo:         { metaTitle: '', metaDesc: '', gaId: '', pixelId: '' },
  maintenance: { enabled: false, message: 'الموقع تحت الصيانة، سنعود قريباً.', allowedIPs: '' },
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function SettingsInput({ label, value, onChange, type = 'text', placeholder, dir = 'rtl', hint, disabled }) {
  return (
    <div>
      <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">{label}</label>
      <input type={type} value={value ?? ''} onChange={e => onChange(e.target.value)}
        placeholder={placeholder} dir={dir} disabled={disabled}
        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all disabled:bg-gray-50 disabled:text-gray-400" />
      {hint && <p className="text-[10px] text-gray-400 mt-1 text-right">{hint}</p>}
    </div>
  )
}

function Toggle({ label, checked, onChange, desc }) {
  return (
    <div className="flex items-start gap-3 justify-between py-2">
      <button type="button" onClick={() => onChange(!checked)}
        className={`w-11 h-6 rounded-full relative transition-colors shrink-0 mt-0.5 ${checked ? 'bg-green-500' : 'bg-gray-300'}`}>
        <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${checked ? 'right-1' : 'left-1'}`} />
      </button>
      <div className="text-right">
        <p className="text-sm font-semibold text-neutral-900">{label}</p>
        {desc && <p className="text-[11px] text-gray-400 mt-0.5">{desc}</p>}
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function Settings() {
  const toast = useToast()

  const [activeTab,     setActiveTab]     = useState('general')
  const [settings,      setSettings]      = useState(DEFAULT_SETTINGS)
  const [loading,       setLoading]       = useState(true)
  const [saving,        setSaving]        = useState(false)
  const [testingEmail,  setTestingEmail]  = useState(false)
  const [testEmailAddr, setTestEmailAddr] = useState('')

  // ── Load settings from API ────────────────────────────────────────────────
  useEffect(() => {
    setLoading(true)
    api.get('/admin/settings')
      .then(res => {
        const data = res.data || {}
        setSettings({
          general:     { ...DEFAULT_SETTINGS.general,     ...(data.general     || {}) },
          shipping:    { ...DEFAULT_SETTINGS.shipping,    ...(data.shipping    || {}) },
          payment:     { ...DEFAULT_SETTINGS.payment,     ...(data.payment     || {}) },
          email:       { ...DEFAULT_SETTINGS.email,       ...(data.email       || {}) },
          seo:         { ...DEFAULT_SETTINGS.seo,         ...(data.seo         || {}) },
          maintenance: { ...DEFAULT_SETTINGS.maintenance, ...(data.maintenance || {}) },
        })
      })
      .catch(() => toast.error('فشل تحميل الإعدادات'))
      .finally(() => setLoading(false))
  }, [])

  const set = (tab, key, val) => setSettings(s => ({ ...s, [tab]: { ...s[tab], [key]: val } }))

  // ── Save current tab ──────────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true)
    try {
      await api.put(`/admin/settings/${activeTab}`, settings[activeTab])
      toast.success('تم حفظ الإعدادات بنجاح')
    } catch (err) {
      toast.error(err.message || 'فشل الحفظ')
    } finally {
      setSaving(false)
    }
  }

  // ── Test email ────────────────────────────────────────────────────────────
  const handleTestEmail = async () => {
    if (!testEmailAddr) { toast.error('أدخل إيميل الاختبار'); return }
    setTestingEmail(true)
    try {
      await api.post('/admin/settings/email/test', { to: testEmailAddr })
      toast.success(`تم إرسال إيميل تجريبي إلى ${testEmailAddr}`)
    } catch (err) {
      toast.error(err.message || 'فشل إرسال الإيميل')
    } finally {
      setTestingEmail(false)
    }
  }

  // ── Shipping zones helpers ────────────────────────────────────────────────
  const addShippingZone = () => {
    set('shipping', 'zones', [
      ...(settings.shipping.zones || []),
      { id: `z${Date.now()}`, name: '', regions: [], cost: 0, deliveryTime: '' },
    ])
  }

  const removeZone = (id) => {
    set('shipping', 'zones', settings.shipping.zones.filter(z => z.id !== id))
  }

  const updateZone = (id, key, val) => {
    set('shipping', 'zones', settings.shipping.zones.map(z => z.id === id ? { ...z, [key]: val } : z))
  }

  const card = "bg-white rounded-2xl border border-gray-100 shadow-sm p-5"

  if (loading) {
    return (
      <div className="space-y-5 max-w-3xl">
        <div className="flex items-center justify-between">
          <div className="h-9 w-32 animate-pulse bg-gray-100 rounded-xl" />
          <h1 className="text-2xl font-black text-neutral-900">الإعدادات</h1>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-sm">جاري التحميل...</div>
      </div>
    )
  }

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
          onClick={handleSave} disabled={saving}
          className="inline-flex items-center gap-2 bg-[#18191d] text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-black disabled:opacity-60 transition-colors">
          {saving
            ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />جاري الحفظ...</>
            : '💾 حفظ الإعدادات'
          }
        </motion.button>
        <h1 className="text-2xl font-black text-neutral-900">الإعدادات</h1>
      </motion.div>

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
        {SETTINGS_TABS.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap ${activeTab === t.id ? 'bg-[#18191d] text-white' : 'bg-white border border-gray-200 text-gray-500 hover:border-gray-400'}`}>
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }} className="space-y-4">

          {/* ── General ──────────────────────────────────────────── */}
          {activeTab === 'general' && (
            <div className={`${card} space-y-4`}>
              <h3 className="text-sm font-black text-neutral-900 text-right">إعدادات المتجر</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SettingsInput label="اسم المتجر" value={settings.general.name} onChange={v => set('general', 'name', v)} placeholder="Musc Store" />
                <SettingsInput label="رقم التليفون" value={settings.general.phone} onChange={v => set('general', 'phone', v)} placeholder="01xxxxxxxxx" dir="ltr" />
                <SettingsInput label="البريد الإلكتروني" value={settings.general.email} onChange={v => set('general', 'email', v)} placeholder="info@musc.com" dir="ltr" />
                <div>
                  <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">العملة</label>
                  <div className="relative">
                    <select value={settings.general.currency} onChange={e => set('general', 'currency', e.target.value)} dir="rtl"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 appearance-none">
                      <option value="EGP">جنيه مصري (EGP)</option>
                      <option value="USD">دولار أمريكي (USD)</option>
                      <option value="SAR">ريال سعودي (SAR)</option>
                    </select>
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">وصف المتجر</label>
                <textarea value={settings.general.description ?? ''} onChange={e => set('general', 'description', e.target.value)} rows={3} dir="rtl"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 resize-none" />
              </div>
            </div>
          )}

          {/* ── Shipping ──────────────────────────────────────────── */}
          {activeTab === 'shipping' && (
            <div className="space-y-4">
              <div className={`${card} space-y-4`}>
                <h3 className="text-sm font-black text-neutral-900 text-right">الإعدادات الافتراضية</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <SettingsInput label="تكلفة الشحن الافتراضية (جم)" value={String(settings.shipping.defaultCost ?? '')} onChange={v => set('shipping', 'defaultCost', Number(v))} type="number" dir="ltr" />
                  <SettingsInput label="حد الشحن المجاني (جم)" value={String(settings.shipping.freeShippingMin ?? '')} onChange={v => set('shipping', 'freeShippingMin', Number(v))} type="number" dir="ltr" hint="0 = معطّل" />
                  <SettingsInput label="وقت التوصيل الافتراضي" value={settings.shipping.defaultDeliveryTime ?? ''} onChange={v => set('shipping', 'defaultDeliveryTime', v)} placeholder="2-3 أيام عمل" />
                </div>
              </div>

              <div className={`${card} space-y-4`}>
                <div className="flex items-center justify-between">
                  <button onClick={addShippingZone} className="text-xs font-bold text-blue-500 hover:text-blue-700 flex items-center gap-1 transition-colors">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
                    إضافة منطقة
                  </button>
                  <h3 className="text-sm font-black text-neutral-900">مناطق الشحن</h3>
                </div>
                <div className="space-y-3">
                  {(settings.shipping.zones || []).map(zone => (
                    <div key={zone.id} className="border border-gray-100 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <button onClick={() => removeZone(zone.id)} className="text-red-400 hover:text-red-600 transition-colors">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
                        </button>
                        <input value={zone.name} onChange={e => updateZone(zone.id, 'name', e.target.value)}
                          placeholder="اسم المنطقة" dir="rtl"
                          className="text-sm font-bold text-neutral-900 bg-transparent border-0 text-right focus:outline-none flex-1 mr-2" />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 text-right mb-1">تكلفة الشحن (جم)</label>
                          <input type="number" value={zone.cost} onChange={e => updateZone(zone.id, 'cost', Number(e.target.value))} dir="ltr"
                            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 text-right mb-1">وقت التوصيل</label>
                          <input value={zone.deliveryTime} onChange={e => updateZone(zone.id, 'deliveryTime', e.target.value)}
                            placeholder="2-3 أيام" dir="rtl"
                            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 text-right mb-1.5">المحافظات</label>
                        <div className="flex flex-wrap gap-1.5 justify-end">
                          {GOVS.map(g => (
                            <button key={g} type="button" onClick={() => {
                              const regions = (zone.regions || []).includes(g)
                                ? zone.regions.filter(r => r !== g)
                                : [...(zone.regions || []), g]
                              updateZone(zone.id, 'regions', regions)
                            }}
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border transition-colors ${(zone.regions || []).includes(g) ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'}`}>
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Payment ───────────────────────────────────────────── */}
          {activeTab === 'payment' && (
            <div className="space-y-4">
              <div className={`${card} space-y-3`}>
                <h3 className="text-sm font-black text-neutral-900 text-right">طرق الدفع المتاحة</h3>
                {[
                  { key: 'cash',       label: 'الدفع عند الاستلام',  desc: 'بدون رسوم إضافية',    icon: '💵' },
                  { key: 'card',       label: 'بطاقة بنكية',          desc: 'Paymob',               icon: '💳' },
                  { key: 'wallet',     label: 'محفظة إلكترونية',      desc: 'Fawry / Vodafone Cash', icon: '📱' },
                  { key: 'instalment', label: 'تقسيط',                desc: 'valU / Shahry',         icon: '📆' },
                ].map(m => (
                  <Toggle key={m.key} label={`${m.icon} ${m.label}`} desc={m.desc}
                    checked={!!settings.payment[m.key]}
                    onChange={v => set('payment', m.key, v)} />
                ))}
              </div>
              {settings.payment.card && (
                <div className={`${card} space-y-4`}>
                  <h3 className="text-sm font-black text-neutral-900 text-right">مفاتيح API</h3>
                  <SettingsInput label="Paymob API Key" value={settings.payment.paymobKey ?? ''} onChange={v => set('payment', 'paymobKey', v)} placeholder="ZXlKaGJHY..." dir="ltr" />
                </div>
              )}
            </div>
          )}

          {/* ── Email ─────────────────────────────────────────────── */}
          {activeTab === 'email' && (
            <div className="space-y-4">
              <div className={`${card} space-y-4`}>
                <h3 className="text-sm font-black text-neutral-900 text-right">إعدادات SMTP</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SettingsInput label="SMTP Host" value={settings.email.smtpHost ?? ''} onChange={v => set('email', 'smtpHost', v)} placeholder="smtp.gmail.com" dir="ltr" />
                  <SettingsInput label="SMTP Port" value={settings.email.smtpPort ?? ''} onChange={v => set('email', 'smtpPort', v)} placeholder="587" dir="ltr" type="number" />
                  <SettingsInput label="اسم المستخدم" value={settings.email.smtpUser ?? ''} onChange={v => set('email', 'smtpUser', v)} placeholder="your@email.com" dir="ltr" />
                  <SettingsInput label="كلمة المرور" value={settings.email.smtpPass ?? ''} onChange={v => set('email', 'smtpPass', v)} placeholder="••••••••" type="password" dir="ltr" />
                  <SettingsInput label="اسم المرسل" value={settings.email.fromName ?? ''} onChange={v => set('email', 'fromName', v)} placeholder="Musc Store" />
                </div>
              </div>
              <div className={`${card} space-y-3`}>
                <h3 className="text-sm font-black text-neutral-900 text-right">إيميل تجريبي</h3>
                <div className="flex gap-3">
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    onClick={handleTestEmail} disabled={testingEmail}
                    className="shrink-0 px-4 py-2.5 bg-[#18191d] text-white text-xs font-bold rounded-xl hover:bg-black disabled:opacity-60 transition-colors flex items-center gap-2">
                    {testingEmail
                      ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />جاري الإرسال...</>
                      : '📤 إرسال'}
                  </motion.button>
                  <input value={testEmailAddr} onChange={e => setTestEmailAddr(e.target.value)}
                    placeholder="test@example.com" dir="ltr" type="email"
                    className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900" />
                </div>
              </div>
            </div>
          )}

          {/* ── SEO ───────────────────────────────────────────────── */}
          {activeTab === 'seo' && (
            <div className={`${card} space-y-4`}>
              <h3 className="text-sm font-black text-neutral-900 text-right">إعدادات SEO</h3>
              <SettingsInput label="Meta Title الافتراضي" value={settings.seo.metaTitle ?? ''}
                onChange={v => set('seo', 'metaTitle', v)}
                hint={`${(settings.seo.metaTitle || '').length}/60 حرف`} />
              <div>
                <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">Meta Description</label>
                <textarea value={settings.seo.metaDesc ?? ''} onChange={e => set('seo', 'metaDesc', e.target.value)} rows={3} dir="rtl"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 resize-none" />
                <p className="text-[10px] text-gray-400 mt-1 text-right">{(settings.seo.metaDesc || '').length}/160 حرف</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SettingsInput label="Google Analytics ID" value={settings.seo.gaId ?? ''} onChange={v => set('seo', 'gaId', v)} placeholder="G-XXXXXXXXXX" dir="ltr" />
                <SettingsInput label="Facebook Pixel ID" value={settings.seo.pixelId ?? ''} onChange={v => set('seo', 'pixelId', v)} placeholder="XXXXXXXXXXXXXXX" dir="ltr" />
              </div>
            </div>
          )}

          {/* ── Maintenance ───────────────────────────────────────── */}
          {activeTab === 'maintenance' && (
            <div className="space-y-4">
              <div className={`${card} space-y-4`}>
                <div className={`p-4 rounded-2xl border ${settings.maintenance.enabled ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
                  <Toggle
                    label="وضع الصيانة"
                    desc={settings.maintenance.enabled ? '⚠️ الموقع محجوب حالياً للعملاء' : 'الموقع يعمل بشكل طبيعي'}
                    checked={!!settings.maintenance.enabled}
                    onChange={v => set('maintenance', 'enabled', v)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 text-right mb-1.5">رسالة الصيانة</label>
                  <textarea value={settings.maintenance.message ?? ''} onChange={e => set('maintenance', 'message', e.target.value)} rows={3} dir="rtl"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 resize-none" />
                </div>
                <SettingsInput
                  label="IPs المسموح لها بالدخول (مفصولة بفواصل)"
                  value={settings.maintenance.allowedIPs ?? ''}
                  onChange={v => set('maintenance', 'allowedIPs', v)}
                  placeholder="192.168.1.1, 10.0.0.1" dir="ltr"
                  hint="Super Admin يدخل دائماً بغض النظر"
                />
              </div>
            </div>
          )}

        </motion.div>
      </AnimatePresence>
    </div>
  )
}

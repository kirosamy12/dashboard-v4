import { useState, useRef, useEffect, useCallback } from 'react'
import { useLocation, Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAdminAuth } from '../../context/AdminAuthContext'
import api from '../../lib/api'

const ROUTE_NAMES = {
  '/overview':      'الرئيسية',
  '/orders':        'الطلبات',
  '/products':      'المنتجات',
  '/products/new':  'إضافة منتج',
  '/analytics':     'التقارير',
  '/customers':     'العملاء',
  '/inventory':     'المخزون',
  '/promotions':    'العروض',
  '/categories':    'الأقسام',
  '/brands':        'البراندات',
  '/users':         'المستخدمين',
  '/settings':      'الإعدادات',
}

// ── ربط أنواع الإشعارات الحقيقية بأيقونات ────────────────────────────────────

const NOTIF_ICONS = {
  new_order:      '🛒',
  low_stock:      '📦',
  new_customer:   '👤',
  coupon_limit:   '🎟️',
  order_cancelled:'❌',
  payment_failed: '💳',
}

// عرض الوقت النسبي بشكل عربي بسيط
function timeAgo(iso) {
  if (!iso) return ''
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60)      return 'الآن'
  if (diff < 3600)    return `منذ ${Math.floor(diff / 60)} دقيقة`
  if (diff < 86400)   return `منذ ${Math.floor(diff / 3600)} ساعة`
  return `منذ ${Math.floor(diff / 86400)} يوم`
}

export default function AdminTopbar() {
  const { user }   = useAdminAuth()
  const location   = useLocation()
  const bellRef    = useRef(null)

  const navigate = useNavigate()

  const [showNotif, setShowNotif]         = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unread, setUnread]               = useState(0)
  const [dropdownPos, setDropdownPos]     = useState({ top: 0, left: 0 })

  // ── جلب الإشعارات الحقيقية ──────────────────────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/admin/notifications?limit=20')
      setNotifications((res.data || []).map(n => ({
        id:      n.id,
        type:    n.type,
        message: `${n.title} — ${n.message}`,
        time:    timeAgo(n.createdAt),
        read:    n.isRead,
        link:    n.link,
      })))
      setUnread(res.unreadCount || 0)
    } catch {
      // سكات — الجرس مش يكسر الصفحة
    }
  }, [])

  const fetchUnread = useCallback(async () => {
    try {
      const res = await api.get('/admin/notifications/unread-count')
      setUnread(res.data?.count || 0)
    } catch { /* silent */ }
  }, [])

  useEffect(() => { fetchNotifications(); fetchUnread() }, [fetchNotifications, fetchUnread])

  // Poll للعدد الجديد كل 30 ثانية
  useEffect(() => {
    const t = setInterval(fetchUnread, 30000)
    return () => clearInterval(t)
  }, [fetchUnread])

  // لما تفتح القائمة — حدّث القايمة كاملة
  useEffect(() => {
    if (showNotif) fetchNotifications()
  }, [showNotif, fetchNotifications])

  // ── Build breadcrumb ──────────────────────────────────────────────────────
  const segments   = location.pathname.split('/').filter(Boolean)
  const breadcrumbs = segments.map((seg, i) => {
    const path  = '/' + segments.slice(0, i + 1).join('/')
    const label = ROUTE_NAMES[path] || (seg.match(/^\d+$/) ? `#${seg}` : seg)
    return { path, label }
  })

  // ── Calculate fixed position when opening ────────────────────────────────
  const handleBellClick = () => {
    if (!showNotif && bellRef.current) {
      const rect = bellRef.current.getBoundingClientRect()
      setDropdownPos({
        top:  rect.bottom + 8,
        left: rect.left - 280 + rect.width, // align right edge with bell
      })
    }
    setShowNotif(v => !v)
  }

  // Close on route change
  useEffect(() => { setShowNotif(false) }, [location.pathname])

  const markAllRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    setUnread(0)
    try { await api.patch('/admin/notifications/read-all') } catch { /* silent */ }
  }

  const markOneRead = async (n) => {
    if (!n.read) {
      setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))
      setUnread(u => Math.max(0, u - 1))
      try { await api.patch(`/admin/notifications/${n.id}/read`) } catch { /* silent */ }
    }
    if (n.link) navigate(n.link)
  }

  return (
    <>
      <header className="h-14 bg-white border-b border-gray-100 flex items-center justify-between px-6 shrink-0 relative z-30">

        {/* Left: Notification bell */}
        <div className="flex items-center gap-2">
          <button
            ref={bellRef}
            onClick={handleBellClick}
            className="relative w-9 h-9 rounded-xl hover:bg-gray-100 flex items-center justify-center transition-colors text-gray-500"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
            <AnimatePresence>
              {unread > 0 && (
                <motion.span
                  key="badge"
                  initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                  className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center pointer-events-none"
                >
                  {unread}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>

        {/* Right: Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-right">
          {breadcrumbs.map((crumb, i) => (
            <span key={crumb.path} className="flex items-center gap-1.5">
              {i < breadcrumbs.length - 1 ? (
                <>
                  <Link to={crumb.path} className="text-gray-400 hover:text-neutral-900 transition-colors font-medium text-xs">
                    {crumb.label}
                  </Link>
                  <svg className="w-3 h-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
                  </svg>
                </>
              ) : (
                <span className="text-xs font-bold text-neutral-900">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      </header>

      {/* ── Notifications dropdown — rendered as FIXED portal ────────────── */}
      <AnimatePresence>
        {showNotif && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-[9998]"
              onClick={() => setShowNotif(false)}
            />

            {/* Panel */}
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              style={{ top: dropdownPos.top, left: dropdownPos.left }}
              className="fixed z-[9999] w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/60">
                <button
                  onClick={markAllRead}
                  className="text-[11px] text-blue-500 hover:text-blue-700 font-semibold transition-colors"
                >
                  قراءة الكل
                </button>
                <div className="flex items-center gap-2">
                  {unread > 0 && (
                    <span className="text-[10px] font-bold bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full">
                      {unread} جديد
                    </span>
                  )}
                  <p className="text-sm font-black text-neutral-900">الإشعارات</p>
                </div>
              </div>

              {/* List */}
              <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                {notifications.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-8">لا توجد إشعارات 🎉</p>
                ) : notifications.map((n, i) => (
                  <motion.div
                    key={n.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors ${!n.read ? 'bg-blue-50/50' : ''}`}
                    onClick={() => markOneRead(n)}
                  >
                    <span className="text-lg shrink-0 mt-0.5">{NOTIF_ICONS[n.type] || '🔔'}</span>
                    <div className="flex-1 min-w-0 text-right">
                      <p className={`text-xs leading-relaxed ${!n.read ? 'font-semibold text-neutral-800' : 'text-gray-600'}`}>
                        {n.message}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{n.time}</p>
                    </div>
                    {!n.read && (
                      <span className="w-2 h-2 bg-blue-500 rounded-full shrink-0 mt-1.5" />
                    )}
                  </motion.div>
                ))}
              </div>

              {/* Footer */}
              <div className="border-t border-gray-100 px-4 py-2.5 text-center">
                <button className="text-xs text-gray-400 hover:text-neutral-900 font-semibold transition-colors">
                  عرض كل الإشعارات
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

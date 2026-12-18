import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import StatsCard from '../components/common/StatsCard'
import StatusBadge from '../components/common/StatusBadge'
import { useAdminAuth } from '../context/AdminAuthContext'
import { formatCurrency, formatRelative } from '../utils/formatters'
import api from '../lib/api'

// ─── Mini Chart ───────────────────────────────────────────────────────────────

function MiniChart({ data }) {
  const max = Math.max(...data.map(d => d.value), 1)
  const [hovered, setHovered] = useState(null)

  return (
    <div className="space-y-3">
      <div className="flex items-end gap-1.5 h-28">
        {data.map((d, i) => {
          const h   = Math.round((d.value / max) * 100)
          const isHov = hovered === i
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative"
              onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}>
              {isHov && (
                <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                  className="bg-neutral-900 text-white text-[9px] font-bold px-2 py-1 rounded-lg whitespace-nowrap absolute -translate-y-8 z-10">
                  {formatCurrency(d.value)}
                </motion.div>
              )}
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${h}%` }}
                transition={{ delay: i * 0.03, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className={`w-full rounded-t-lg relative transition-colors ${i === data.length - 1 ? 'bg-[#18191d]' : isHov ? 'bg-neutral-700' : 'bg-gray-200'}`}
                style={{ minHeight: 4 }}
              />
            </div>
          )
        })}
      </div>
      <div className="flex gap-1.5">
        {data.map((d, i) => (
          <div key={i} className="flex-1 text-center text-[9px] text-gray-400 truncate">{d.month}</div>
        ))}
      </div>
    </div>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-gray-100 rounded-lg ${className}`} />
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const PERIOD_MAP = { شهري: '30d', أسبوعي: '7d', يومي: '1d' }

export default function Overview() {
  const { user } = useAdminAuth()

  const [chartPeriod, setChartPeriod] = useState('شهري')
  const [loading,     setLoading]     = useState(true)

  const [stats,        setStats]       = useState(null)
  const [revenueChart, setRevenue]     = useState([])
  const [recentOrders, setOrders]      = useState([])
  const [topProducts,  setTopProducts] = useState([])
  const [lowStock,     setLowStock]    = useState([])
  const [pendingCount, setPending]     = useState(0)

  // جلب الـ stats + orders + top products مرة واحدة
  useEffect(() => {
    setLoading(true)
    Promise.all([
      api.get('/admin/analytics/overview'),
      api.get('/admin/orders?limit=6&sort=createdAt&dir=desc'),
      api.get('/admin/analytics/top-products?limit=5'),
      api.get('/admin/analytics/low-stock?threshold=10'),
      api.get('/admin/orders?limit=5&status=PENDING'),
    ])
      .then(([overviewRes, ordersRes, topRes, stockRes, pendingRes]) => {
        setStats(overviewRes.data)
        setOrders(ordersRes.data)
        setTopProducts(topRes.data)
        setLowStock(stockRes.data)
        setPending(pendingRes.pagination?.total || 0)
      })
      .catch(err => console.error('Overview fetch:', err.message))
      .finally(() => setLoading(false))
  }, [])

  // جلب الـ chart عند تغيير الـ period
  useEffect(() => {
    const period = PERIOD_MAP[chartPeriod] || '30d'
    api.get(`/admin/analytics/revenue?period=${period}`)
      .then(res => {
        // تحويل من { date, revenue } إلى { month, value }
        const data = (res.data || []).map(d => ({
          month: d.date.slice(5),   // MM-DD
          value: d.revenue,
        }))
        setRevenue(data)
      })
      .catch(() => {})
  }, [chartPeriod])

  const chartTotal = revenueChart.reduce((s, d) => s + d.value, 0)

  const fadeUp = {
    hidden: { opacity: 0, y: 16 },
    show:   { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
  }

  return (
    <motion.div
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
      initial="hidden" animate="show"
      className="space-y-6"
    >
      {/* Page header */}
      <motion.div variants={fadeUp} className="flex items-center justify-between">
        <p className="text-sm text-gray-400">مرحباً، <span className="font-bold text-neutral-900">{user?.name}</span> 👋</p>
        <h1 className="text-2xl font-black text-neutral-900">الرئيسية</h1>
      </motion.div>

      {/* KPI Cards */}
      <motion.div variants={fadeUp} className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {loading ? Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        )) : (<>
          <StatsCard
            title="إجمالي الإيرادات"
            value={formatCurrency(stats?.revenue?.total || 0)}
            change={stats?.revenue?.growth}
            period="مقارنة بالشهر السابق"
            color="green"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"/></svg>}
          />
          <StatsCard
            title="الطلبات اليوم"
            value={String(stats?.orders?.today || 0)}
            period={`إجمالي: ${stats?.orders?.total || 0} طلب`}
            color="blue"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"/></svg>}
          />
          <StatsCard
            title="عدد العملاء"
            value={String(stats?.customers?.total || 0)}
            period={`${stats?.customers?.newThisMonth || 0} جديد هذا الشهر`}
            color="purple"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"/></svg>}
          />
          <StatsCard
            title="المنتجات"
            value={String(stats?.products?.total || 0)}
            period={`${stats?.products?.lowStock || 0} مخزون منخفض`}
            color="amber"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"/></svg>}
          />
        </>)}
      </motion.div>

      {/* Row 2: Chart + Needs Action */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Sales Chart */}
        <motion.div variants={fadeUp} className="xl:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
              {(['شهري', 'أسبوعي', 'يومي']).map(p => (
                <motion.button
                  key={p}
                  onClick={() => setChartPeriod(p)}
                  animate={chartPeriod === p
                    ? { backgroundColor: '#fff', color: '#18191d' }
                    : { backgroundColor: 'transparent', color: '#6b7280' }}
                  transition={{ duration: 0.2 }}
                  className="text-[11px] font-semibold px-3 py-1 rounded-lg transition-colors shadow-sm"
                >
                  {p}
                </motion.button>
              ))}
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400">إجمالي الفترة</p>
              <motion.p key={chartPeriod} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                className="text-lg font-black text-neutral-900">
                {formatCurrency(chartTotal)}
              </motion.p>
            </div>
          </div>
          {revenueChart.length > 0
            ? <MiniChart data={revenueChart} />
            : <Skeleton className="h-28 w-full" />}
        </motion.div>

        {/* Needs Action — Pending orders */}
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded-lg">
              {pendingCount} طلب
            </span>
            <h3 className="text-sm font-black text-neutral-900">تحتاج تدخل</h3>
          </div>
          <div className="space-y-3">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)
            ) : recentOrders.filter(o => o.status === 'PENDING').length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-6">لا توجد طلبات معلقة 🎉</p>
            ) : (
              recentOrders.filter(o => o.status === 'PENDING').map(order => (
                <Link key={order.id} to={`/orders/${order.id}`}
                  className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-100 hover:border-amber-300 transition-colors">
                  <span className="text-[11px] text-gray-400">{formatRelative(order.createdAt)}</span>
                  <div className="text-right">
                    <p className="text-xs font-bold text-neutral-900">{order.orderNumber}</p>
                    <p className="text-[11px] text-gray-500">{order.customer?.name}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
          {pendingCount > 0 && (
            <Link to="/orders?status=PENDING"
              className="mt-3 flex items-center justify-center gap-1 text-xs text-amber-600 font-semibold hover:text-amber-800 transition-colors">
              معالجة الكل
            </Link>
          )}
        </motion.div>
      </div>

      {/* Row 3: Recent Orders + Stock Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Recent Orders */}
        <motion.div variants={fadeUp} className="xl:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
            <Link to="/orders" className="text-xs text-blue-500 hover:text-blue-700 font-semibold flex items-center gap-1">
              عرض الكل
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
            </Link>
            <h3 className="text-sm font-black text-neutral-900">آخر الطلبات</h3>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}
            </div>
          ) : recentOrders.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-10">لا توجد طلبات بعد</p>
          ) : (
            <table className="w-full text-right">
              <thead>
                <tr className="border-b border-gray-50 bg-gray-50/50">
                  {['الحالة', 'التاريخ', 'المبلغ', 'العميل', 'رقم الطلب'].map(h => (
                    <th key={h} className="px-5 py-2.5 text-[10px] font-bold text-gray-400 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentOrders.map((order, i) => (
                  <motion.tr key={order.id}
                    initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="hover:bg-gray-50/60 transition-colors cursor-pointer">
                    <td className="px-5 py-3"><StatusBadge status={order.status?.toLowerCase()} size="xs" /></td>
                    <td className="px-5 py-3 text-[11px] text-gray-400 whitespace-nowrap">{formatRelative(order.createdAt)}</td>
                    <td className="px-5 py-3 text-xs font-black text-neutral-900">{formatCurrency(order.total)}</td>
                    <td className="px-5 py-3 text-xs text-neutral-700">{order.customer?.name}</td>
                    <td className="px-5 py-3">
                      <Link to={`/orders/${order.id}`} className="text-[11px] font-mono text-blue-500 hover:text-blue-700">
                        {order.orderNumber}
                      </Link>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.div>

        {/* Low Stock Alerts */}
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <Link to="/inventory" className="text-xs text-blue-500 hover:text-blue-700 font-semibold">عرض الكل</Link>
            <h3 className="text-sm font-black text-neutral-900">تنبيهات المخزون</h3>
          </div>
          <div className="space-y-3">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10" />)
            ) : lowStock.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-6">المخزون بخير 🎉</p>
            ) : (
              lowStock.slice(0, 5).map((item, i) => {
                const isOut = item.stock === 0
                const pct   = Math.min((item.stock / (item.stockThreshold || 5)) * 100, 100)
                return (
                  <motion.div key={item.productId || item.id}
                    initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isOut ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>
                        {isOut ? 'نفذ' : `${item.stock} قطعة`}
                      </span>
                      <div className="text-right">
                        <p className="text-xs font-bold text-neutral-800 truncate max-w-[140px]">{item.nameAr}</p>
                        <p className="text-[10px] text-gray-400">{item.sku}</p>
                      </div>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                        transition={{ delay: i * 0.08 + 0.2, duration: 0.5 }}
                        className={`h-full rounded-full ${isOut ? 'bg-red-500' : 'bg-amber-400'}`}
                      />
                    </div>
                  </motion.div>
                )
              })
            )}
          </div>
        </motion.div>
      </div>

      {/* Row 4: Top Products */}
      <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
          <Link to="/products" className="text-xs text-blue-500 hover:text-blue-700 font-semibold">عرض الكل</Link>
          <h3 className="text-sm font-black text-neutral-900">أكثر المنتجات مبيعاً</h3>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
          </div>
        ) : topProducts.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">لا توجد مبيعات بعد</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {topProducts.map((p, i) => (
              <motion.div key={p.productId}
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50/60 transition-colors">
                <span className="text-xs font-black text-gray-300 w-5 shrink-0">{i + 1}</span>
                <div className="flex-1 min-w-0 text-right">
                  <p className="text-xs font-bold text-neutral-800 truncate">{p.productName}</p>
                  <p className="text-[11px] text-gray-400">{p.totalQty} وحدة مباعة</p>
                </div>
                <p className="text-sm font-black text-neutral-900 shrink-0">{formatCurrency(p.totalRevenue)}</p>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

    </motion.div>
  )
}

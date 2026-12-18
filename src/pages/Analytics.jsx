import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAnalytics } from '../hooks/useAnalytics'
import { formatCurrency, formatDate } from '../utils/formatters'

// ─── Empty state للـ charts ────────────────────────────────────────────────────

function EmptyChart() {
  return (
    <div className="flex items-center justify-center h-32 text-gray-300 text-xs font-semibold">
      لا توجد بيانات لعرضها
    </div>
  )
}

// ─── Chart Components ─────────────────────────────────────────────────────────

function BarChart({ data, valueKey = 'sales', color = '#18191d', height = 180 }) {
  const [hov, setHov] = useState(null)
  const fmtVal = (v) => valueKey === 'sales' ? formatCurrency(v) : String(v)

  if (!data || data.length === 0) return <EmptyChart />

  const max = Math.max(...data.map(d => d[valueKey]), 1)

  return (
    <div className="relative">
      {/* Tooltip */}
      {hov !== null && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 bg-neutral-900 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg whitespace-nowrap z-10 pointer-events-none">
          {data[hov]?.label} — {fmtVal(data[hov]?.[valueKey])}
        </div>
      )}

      <div className="flex items-end gap-1" style={{ height }}>
        {data.map((d, i) => {
          const h = Math.max(Math.round((d[valueKey] / max) * (height - 20)), 4)
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-0.5 cursor-pointer"
              onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: h }}
                transition={{ delay: i * 0.03, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                style={{ backgroundColor: hov === i ? '#374151' : color, minHeight: 4 }}
                className="w-full rounded-t-md"
              />
            </div>
          )
        })}
      </div>

      {/* X labels */}
      <div className="flex gap-1 mt-1.5">
        {data.map((d, i) => (
          <div key={i} className="flex-1 text-center text-[9px] text-gray-400 truncate">{d.label}</div>
        ))}
      </div>
    </div>
  )
}

function LineChart({ data, valueKey = 'sales', color = '#18191d', height = 180 }) {
  const [hov, setHov] = useState(null)
  const W = 100
  const H = height - 24

  if (!data || data.length < 2) return <EmptyChart />

  const max = Math.max(...data.map(d => d[valueKey]), 1)
  const min = Math.min(...data.map(d => d[valueKey]))

  const pts = data.map((d, i) => ({
    x: (i / (data.length - 1)) * W,
    y: H - ((d[valueKey] - min) / (max - min || 1)) * (H - 8) - 4,
    d,
  }))

  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const fill = `${path} L ${pts[pts.length - 1].x} ${H} L 0 ${H} Z`

  return (
    <div className="relative" style={{ height: height + 20 }}>
      <svg viewBox={`0 0 100 ${H + 4}`} preserveAspectRatio="none" className="w-full" style={{ height: H + 4 }}>
        {/* Grid lines */}
        {[0.25, 0.5, 0.75, 1].map(r => (
          <line key={r} x1="0" x2="100" y1={H * (1 - r) + 4} y2={H * (1 - r) + 4}
            stroke="#f3f4f6" strokeWidth="0.5" />
        ))}
        {/* Area fill */}
        <path d={fill} fill={color} fillOpacity="0.08" />
        {/* Line */}
        <path d={path} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Points */}
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={hov === i ? 2 : 1.2}
            fill={color} stroke="white" strokeWidth="0.8"
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} />
        ))}
      </svg>

      {/* Tooltip */}
      {hov !== null && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-neutral-900 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg whitespace-nowrap z-10 pointer-events-none">
          {pts[hov]?.d.label} — {valueKey === 'sales' ? formatCurrency(pts[hov]?.d[valueKey]) : pts[hov]?.d[valueKey]}
        </div>
      )}

      {/* X labels */}
      <div className="flex gap-1 mt-1">
        {data.filter((_, i) => i % Math.ceil(data.length / 7) === 0 || i === data.length - 1).map((d, i) => (
          <div key={i} style={{ flex: 'none', width: `${100 / (data.length)}%` }}
            className="text-center text-[9px] text-gray-400 truncate">{d.label}</div>
        ))}
      </div>
    </div>
  )
}

function DonutChart({ data, size = 160 }) {
  const [hov, setHov] = useState(null)

  const total = (data || []).reduce((s, d) => s + d.value, 0)
  if (!data || data.length === 0 || total === 0) return <EmptyChart />

  const radius = 56
  const cx = size / 2
  const cy = size / 2

  let cumulative = 0
  const slices = data.map(d => {
    const startAngle = (cumulative / total) * Math.PI * 2 - Math.PI / 2
    cumulative += d.value
    const endAngle = (cumulative / total) * Math.PI * 2 - Math.PI / 2
    const x1 = cx + radius * Math.cos(startAngle)
    const y1 = cy + radius * Math.sin(startAngle)
    const x2 = cx + radius * Math.cos(endAngle)
    const y2 = cy + radius * Math.sin(endAngle)
    const large = endAngle - startAngle > Math.PI ? 1 : 0
    const inner = radius - 20
    const ix1 = cx + inner * Math.cos(startAngle)
    const iy1 = cy + inner * Math.sin(startAngle)
    const ix2 = cx + inner * Math.cos(endAngle)
    const iy2 = cy + inner * Math.sin(endAngle)
    return { ...d, path: `M ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${inner} ${inner} 0 ${large} 0 ${ix1} ${iy1} Z` }
  })

  const hovered = hov !== null ? data[hov] : null

  return (
    <div className="flex items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
          {slices.map((s, i) => (
            <motion.path key={i} d={s.path} fill={s.color}
              opacity={hov === null || hov === i ? 1 : 0.5}
              whileHover={{ scale: 1.03, originX: '50%', originY: '50%' }}
              style={{ cursor: 'pointer', transformOrigin: `${cx}px ${cy}px` }}
              onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} />
          ))}
        </svg>
        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <p className="text-[10px] text-gray-400">{hovered ? hovered.label : 'الكل'}</p>
          <p className="text-sm font-black text-neutral-900">{hovered ? `${hovered.value}%` : '100%'}</p>
        </div>
      </div>

      {/* Legend */}
      <div className="space-y-2 text-right">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 cursor-pointer" onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
            <span className="text-xs font-semibold text-neutral-700">{d.label}</span>
            <span className="text-xs font-black text-neutral-900">{d.value}%</span>
            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'sales',     label: 'المبيعات' },
  { id: 'products',  label: 'المنتجات' },
  { id: 'customers', label: 'العملاء' },
  { id: 'payments',  label: 'المدفوعات' },
]

const PERIODS = [
  { id: 'daily',   label: 'يومي' },
  { id: 'weekly',  label: 'أسبوعي' },
  { id: 'monthly', label: 'شهري' },
]

export default function Analytics() {
  const {
    period, setPeriod, tab, setTab,
    chartData, totalSales, totalOrders, avgOrderValue, cancelRate,
    topProducts, paymentDist, topCustomers,
  } = useAnalytics()

  const fadeUp = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } }
  const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } }

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">

      {/* Header */}
      <motion.div variants={fadeUp} className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => alert('تصدير...')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50 transition-colors text-gray-600">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
            تصدير PDF
          </button>
        </div>
        <h1 className="text-2xl font-black text-neutral-900">التقارير</h1>
      </motion.div>

      {/* Tabs + Period toggle */}
      <motion.div variants={fadeUp} className="flex items-center justify-between flex-wrap gap-3 border-b border-gray-200 pb-0">
        <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-0.5">
          {PERIODS.map(p => (
            <button key={p.id} onClick={() => setPeriod(p.id)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${period === p.id ? 'bg-white text-neutral-900 shadow-sm' : 'text-gray-500 hover:text-neutral-700'}`}>
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`text-sm font-bold pb-3 px-3 border-b-2 transition-colors ${tab === t.id ? 'border-neutral-900 text-neutral-900' : 'border-transparent text-gray-400 hover:text-neutral-700'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* ── Tab: Sales ──────────────────────────────────────────────── */}
      {tab === 'sales' && (
        <>
          {/* KPIs */}
          <motion.div variants={fadeUp} className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { label: 'إجمالي المبيعات',  value: formatCurrency(totalSales),  change: '+12%', up: true  },
              { label: 'عدد الطلبات',      value: String(totalOrders),          change: '+8%',  up: true  },
              { label: 'متوسط قيمة الطلب',value: formatCurrency(avgOrderValue), change: '+3%',  up: true  },
              { label: 'نسبة الإلغاء',    value: `${cancelRate}%`,             change: '-2%',  up: false },
            ].map((kpi, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${kpi.up ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                    {kpi.change}
                  </span>
                  <p className="text-xs text-gray-400">{kpi.label}</p>
                </div>
                <p className="text-xl font-black text-neutral-900 text-right">{kpi.value}</p>
              </motion.div>
            ))}
          </motion.div>

          {/* Chart */}
          <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-neutral-900" />
                <span className="text-xs text-gray-500">المبيعات</span>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">إجمالي الفترة</p>
                <p className="text-lg font-black text-neutral-900">{formatCurrency(totalSales)}</p>
              </div>
            </div>
            <LineChart data={chartData} valueKey="sales" height={200} />
          </motion.div>

          {/* Orders bar */}
          <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500" />
                <span className="text-xs text-gray-500">عدد الطلبات</span>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">إجمالي الطلبات</p>
                <p className="text-lg font-black text-neutral-900">{totalOrders}</p>
              </div>
            </div>
            <BarChart data={chartData} valueKey="orders" color="#3b82f6" height={160} />
          </motion.div>
        </>
      )}

      {/* ── Tab: Products ───────────────────────────────────────────── */}
      {tab === 'products' && (
        <motion.div variants={fadeUp} className="space-y-5">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 text-right">
              <h3 className="text-sm font-black text-neutral-900">أكثر المنتجات مبيعاً</h3>
            </div>
            {topProducts.map((p, i) => (
              <motion.div key={p.id}
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.07 }}
                className="flex items-center gap-4 px-5 py-3.5 border-b border-gray-50 last:border-0 hover:bg-gray-50/60 transition-colors">
                {/* Rank */}
                <span className={`text-sm font-black w-6 shrink-0 text-center ${i < 3 ? 'text-amber-500' : 'text-gray-300'}`}>
                  {i + 1}
                </span>
                {/* Bar */}
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-gray-500">{p.pct}%</span>
                    <div className="flex items-center gap-2 justify-end">
                      <span className="text-xs font-bold text-neutral-900 truncate max-w-[140px]">{p.name}</span>
                    </div>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${p.pct}%` }}
                      transition={{ delay: i * 0.07 + 0.2, duration: 0.5 }}
                      className="h-full bg-neutral-900 rounded-full" />
                  </div>
                </div>
                {/* Stats */}
                <div className="text-right shrink-0 space-y-0.5">
                  <p className="text-xs font-black text-neutral-900">{formatCurrency(p.revenue)}</p>
                  <p className="text-[10px] text-gray-400">{p.units} وحدة</p>
                </div>
                {/* Image */}
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 shrink-0 flex items-center justify-center">
                  {p.image
                    ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                    : <span className="text-[9px] font-bold text-gray-400">لا صورة</span>}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── Tab: Customers ──────────────────────────────────────────── */}
      {tab === 'customers' && (
        <motion.div variants={fadeUp} className="space-y-5">
          {/* Chart */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-purple-500" />
                <span className="text-xs text-gray-500">عملاء جدد</span>
              </div>
              <p className="text-sm font-black text-neutral-900 text-right">نمو العملاء</p>
            </div>
            <BarChart data={chartData} valueKey="customers" color="#8b5cf6" height={160} />
          </div>

          {/* Top customers */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
              <Link to="/customers" className="text-xs text-blue-500 hover:text-blue-700 font-semibold">عرض الكل</Link>
              <h3 className="text-sm font-black text-neutral-900">أكثر العملاء إنفاقاً</h3>
            </div>
            {topCustomers.map((c, i) => (
              <motion.div key={c.id}
                initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="flex items-center gap-4 px-5 py-3.5 border-b border-gray-50 last:border-0 hover:bg-gray-50/60 transition-colors cursor-pointer"
                onClick={() => {}}>
                <span className="text-xs font-black text-gray-300 w-5 text-center">{i + 1}</span>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0`}
                  style={{ backgroundColor: ['#18191d','#3b82f6','#8b5cf6','#16a34a','#ea580c'][i] }}>
                  {c.name.split(' ').map(w => w[0]).slice(0, 2).join('')}
                </div>
                <div className="flex-1 text-right">
                  <p className="text-xs font-bold text-neutral-900">{c.name}</p>
                  <p className="text-[10px] text-gray-400">{c.orders} طلب</p>
                </div>
                <p className="text-sm font-black text-neutral-900 shrink-0">{formatCurrency(c.total)}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── Tab: Payments ───────────────────────────────────────────── */}
      {tab === 'payments' && (
        <motion.div variants={fadeUp} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Donut chart */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="text-sm font-black text-neutral-900 text-right mb-5">توزيع طرق الدفع</h3>
              <DonutChart data={paymentDist} size={160} />
            </div>

            {/* Payments KPIs */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
              <h3 className="text-sm font-black text-neutral-900 text-right">ملخص المدفوعات</h3>
              <div className="space-y-3">
                {[
                  { label: 'إجمالي المبيعات',      value: formatCurrency(totalSales),          color: 'bg-green-500' },
                  { label: 'إجمالي الاسترجاعات',   value: formatCurrency(totalSales * 0.03),  color: 'bg-red-500' },
                  { label: 'صافي الإيرادات',       value: formatCurrency(totalSales * 0.97),  color: 'bg-neutral-900' },
                  { label: 'متوسط قيمة المعاملة', value: formatCurrency(avgOrderValue),       color: 'bg-blue-500' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 justify-between py-2 border-b border-gray-50 last:border-0">
                    <span className="text-sm font-black text-neutral-900">{item.value}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">{item.label}</span>
                      <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

    </motion.div>
  )
}

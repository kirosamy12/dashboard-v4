import { useState, useEffect } from 'react'
import api from '../lib/api'

// الصفحة بتبعت daily/weekly/monthly — الـ API بياخد 7d/30d/90d/1y
const PERIOD_TO_API = {
  daily:   '30d',   // تفصيل يومي لآخر 30 يوم
  weekly:  '90d',
  monthly: '1y',
}

export function useAnalytics() {
  const [period, setPeriod] = useState('daily')   // daily | weekly | monthly (شكل الصفحة)
  const [tab,    setTab]    = useState('sales')

  const [salesData,      setSalesData]      = useState(null)
  const [topProducts,    setTopProducts]    = useState([])
  const [payments,       setPayments]       = useState(null)
  const [customerGrowth, setCustomerGrowth] = useState([])
  const [topCustomers,   setTopCustomers]   = useState([])
  const [loading,        setLoading]        = useState(false)

  useEffect(() => {
    const apiPeriod = PERIOD_TO_API[period] || '30d'
    setLoading(true)
    Promise.all([
      api.get(`/admin/analytics/sales?period=${apiPeriod}`).catch(() => null),
      api.get('/admin/analytics/top-products?limit=5').catch(() => null),
      api.get('/admin/analytics/payments').catch(() => null),
      api.get(`/admin/analytics/customer-growth?period=${apiPeriod}`).catch(() => null),
      api.get('/admin/customers?limit=5&sort=createdAt&dir=desc').catch(() => null),
    ])
      .then(([salesRes, topRes, payRes, growthRes, custRes]) => {
        // Sales chart
        const chart = (salesRes?.data?.chart || []).map(d => ({
          label:  d.date.slice(5),
          date:   d.date,
          sales:  d.sales  ?? 0,
          orders: d.orders ?? 0,
          customers: 0,   // يتملأ من الـ growth تحت
        }))
        setSalesData(salesRes?.data || null)

        // Customer growth — دمج عدد العملاء الجدد على نفس الـ chart
        const growthMap = new Map()
        ;(growthRes?.data || []).forEach(g => growthMap.set(g.date, g.count))
        chart.forEach(item => { item.customers = growthMap.get(item.date) ?? 0 })
        setCustomerGrowth(growthRes?.data || [])

        // Top products
        setTopProducts((topRes?.data || []).map(p => ({
          id:      p.productId,
          name:    p.productName,
          image:   null,
          units:   p.totalQty     ?? 0,
          revenue: p.totalRevenue ?? 0,
          pct:     0,
        })))

        // Payments
        setPayments(payRes?.data || null)

        // Top customers — نجيب تفاصيل كل عميل (totalSpent) على حد سواء
        const list = custRes?.data || []
        Promise.all(
          list.map(c => api.get(`/admin/customers/${c.id}`).then(r => r.data).catch(() => null))
        ).then(details => {
          setTopCustomers(details.map((d, i) => ({
            id:     list[i]?.id || `c${i}`,
            name:   d?.name || list[i]?.name || 'عميل',
            phone:  d?.phone || list[i]?.phone || '',
            orders: d?.orderCount   ?? 0,
            total:  d?.totalSpent   ?? 0,
          })))
        })
      })
      .finally(() => setLoading(false))
  }, [period])

  // شكل الـ chart اللي الصفحة بتستهلكه
  const chartData = salesData
    ? (salesData.chart || []).map((d, i, arr) => {
        const growthMap = new Map((customerGrowth || []).map(g => [g.date, g.count]))
        return {
          label: d.date.slice(5),
          date:  d.date,
          sales:  d.sales  ?? 0,
          orders: d.orders ?? 0,
          customers: growthMap.get(d.date) ?? 0,
          _i: i, _len: arr.length,
        }
      })
    : []

  const PAYMENT_COLORS = { CASH: '#18191d', CARD: '#3b82f6', WALLET: '#8b5cf6', INSTALMENT: '#f97316' }
  const paymentDist = (payments?.methodBreakdown || []).map(m => ({
    label: { CASH: 'كاش', CARD: 'بطاقة', WALLET: 'محفظة', INSTALMENT: 'تقسيط' }[m.method] || m.method,
    value: m.percentage ?? 0,
    color: PAYMENT_COLORS[m.method] || '#6b7280',
  }))

  return {
    period, setPeriod, tab, setTab, loading,
    chartData,
    totalSales:    salesData?.totals?.sales        ?? 0,
    totalOrders:   salesData?.totals?.orders       ?? 0,
    avgOrderValue: salesData?.totals?.avgOrderValue ?? 0,
    cancelRate:    salesData?.totals?.cancelRate   ?? 0,
    topProducts,
    paymentDist,
    topCustomers,
    refunds: payments?.refunds || { count: 0, totalAmount: 0 },
  }
}

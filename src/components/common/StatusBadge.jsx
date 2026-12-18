import { ORDER_STATUSES, PRODUCT_STATUSES, ROLE_LABELS } from '../../utils/constants'

const ALL_STATUSES = {
  ...ORDER_STATUSES,
  ...PRODUCT_STATUSES,
  active:   { label: 'نشط',    color: '#16a34a', bg: '#f0fdf4' },
  disabled: { label: 'معطل',   color: '#dc2626', bg: '#fef2f2' },
  blocked:  { label: 'محظور',  color: '#dc2626', bg: '#fef2f2' },
  success:  { label: 'ناجحة',  color: '#16a34a', bg: '#f0fdf4' },
  paid:     { label: 'مدفوع',  color: '#16a34a', bg: '#f0fdf4' },
  pending:  { label: 'معلق',   color: '#d97706', bg: '#fffbeb' },
  refunded: { label: 'مسترجع', color: '#6b7280', bg: '#f9fafb' },
}

export default function StatusBadge({ status, size = 'sm' }) {
  const cfg = ALL_STATUSES[status] || { label: status, color: '#6b7280', bg: '#f9fafb' }
  const textSize = size === 'xs' ? 'text-[10px]' : 'text-xs'

  return (
    <span
      className={`inline-flex items-center gap-1 ${textSize} font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap`}
      style={{ color: cfg.color, backgroundColor: cfg.bg }}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: cfg.color }} />
      {cfg.label}
    </span>
  )
}

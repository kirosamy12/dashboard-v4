import { motion } from 'framer-motion'

export default function Pagination({ page, total, limit, onChange, onLimitChange, limits = [10, 20, 50] }) {
  const totalPages = Math.ceil(total / limit)
  if (totalPages <= 1 && !onLimitChange) return null

  const pages = []
  const delta = 2
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - delta && i <= page + delta)) {
      pages.push(i)
    } else if (pages[pages.length - 1] !== '...') {
      pages.push('...')
    }
  }

  return (
    <div className="flex items-center justify-between gap-4 pt-4 border-t border-gray-100">
      {/* Result count */}
      <p className="text-xs text-gray-400 shrink-0">
        {((page - 1) * limit) + 1}–{Math.min(page * limit, total)} من {total} نتيجة
      </p>

      {/* Pages */}
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <motion.button
            disabled={page <= 1}
            onClick={() => onChange(page - 1)}
            whileTap={{ scale: 0.9 }}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-100 disabled:opacity-30 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
            </svg>
          </motion.button>

          {pages.map((p, i) => (
            p === '...' ? (
              <span key={`dots-${i}`} className="w-8 h-8 flex items-center justify-center text-gray-400 text-sm">···</span>
            ) : (
              <motion.button
                key={p}
                onClick={() => onChange(p)}
                whileTap={{ scale: 0.9 }}
                animate={p === page ? { backgroundColor: '#18191d', color: '#fff' } : { backgroundColor: '#fff', color: '#6b7280' }}
                transition={{ duration: 0.2 }}
                className="w-8 h-8 rounded-lg text-xs font-bold border border-gray-200 flex items-center justify-center transition-colors hover:border-neutral-400"
              >
                {p}
              </motion.button>
            )
          ))}

          <motion.button
            disabled={page >= totalPages}
            onClick={() => onChange(page + 1)}
            whileTap={{ scale: 0.9 }}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-100 disabled:opacity-30 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
            </svg>
          </motion.button>
        </div>
      )}

      {/* Per page */}
      {onLimitChange && (
        <select
          value={limit}
          onChange={e => { onLimitChange(Number(e.target.value)); onChange(1) }}
          className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-neutral-900 bg-white text-neutral-700"
        >
          {limits.map(l => <option key={l} value={l}>{l} لكل صفحة</option>)}
        </select>
      )}
    </div>
  )
}

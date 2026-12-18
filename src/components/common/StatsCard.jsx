import { motion } from 'framer-motion'

export default function StatsCard({ title, value, change, period, icon, color = 'blue', loading = false, onClick }) {
  const colorMap = {
    blue:   { icon: 'bg-blue-100   text-blue-600',   change: 'text-blue-600'   },
    green:  { icon: 'bg-green-100  text-green-600',  change: 'text-green-600'  },
    amber:  { icon: 'bg-amber-100  text-amber-600',  change: 'text-amber-600'  },
    purple: { icon: 'bg-purple-100 text-purple-600', change: 'text-purple-600' },
    red:    { icon: 'bg-red-100    text-red-600',    change: 'text-red-600'    },
  }
  const cls = colorMap[color] || colorMap.blue
  const isPositive = Number(change) >= 0

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="w-10 h-10 rounded-xl bg-gray-100 animate-pulse" />
          <div className="w-24 h-3 rounded bg-gray-100 animate-pulse" />
        </div>
        <div className="w-28 h-7 rounded bg-gray-100 animate-pulse" />
        <div className="w-16 h-3 rounded bg-gray-100 animate-pulse" />
      </div>
    )
  }

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      onClick={onClick}
      className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3 ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-center justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cls.icon}`}>
          {icon}
        </div>
        <p className="text-xs text-gray-400 text-right">{title}</p>
      </div>

      <motion.p
        key={value}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-2xl font-black text-neutral-900 text-right"
      >
        {value}
      </motion.p>

      {change !== undefined && (
        <div className="flex items-center justify-end gap-1.5">
          <span className="text-[11px] text-gray-400">{period}</span>
          <span className={`text-[11px] font-bold ${isPositive ? 'text-green-600' : 'text-red-500'}`}>
            {isPositive ? '↑' : '↓'} {Math.abs(change)}%
          </span>
        </div>
      )}
    </motion.div>
  )
}

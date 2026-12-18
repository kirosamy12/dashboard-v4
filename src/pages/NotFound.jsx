import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'

export default function NotFound() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="text-center max-w-sm space-y-6"
      >
        {/* Number */}
        <div className="relative">
          <span className="text-[120px] font-black text-gray-100 leading-none select-none">404</span>
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
            className="absolute inset-0 flex items-center justify-center text-5xl"
          >
            🔒
          </motion.div>
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-black text-neutral-900">الصفحة غير موجودة</h1>
          <p className="text-sm text-gray-500">هذه الصفحة غير موجودة أو لا تملك صلاحية للوصول إليها.</p>
        </div>

        <div className="flex items-center justify-center gap-3">
          <button onClick={() => navigate(-1)}
            className="text-xs font-semibold border border-gray-200 px-4 py-2 rounded-xl hover:bg-gray-50 transition-colors text-gray-600">
            العودة
          </button>
          <Link to="/overview"
            className="text-xs font-bold bg-[#18191d] text-white px-4 py-2 rounded-xl hover:bg-black transition-colors">
            الرئيسية
          </Link>
        </div>
      </motion.div>
    </div>
  )
}

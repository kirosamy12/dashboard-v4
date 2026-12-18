import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

export default function Unauthorized() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center space-y-5 max-w-sm"
      >
        <div className="text-6xl">🔒</div>
        <div>
          <h1 className="text-2xl font-black text-neutral-900">غير مصرح</h1>
          <p className="text-sm text-gray-500 mt-2">ليس لديك صلاحية للوصول لهذه الصفحة</p>
        </div>
        <Link to="/overview"
          className="inline-flex items-center gap-2 bg-[#18191d] text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-black transition-colors">
          العودة للرئيسية
        </Link>
      </motion.div>
    </div>
  )
}

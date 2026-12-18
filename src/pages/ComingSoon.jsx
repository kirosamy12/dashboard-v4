import { motion } from 'framer-motion'

export default function ComingSoon({ title }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
      <motion.div
        animate={{ rotate: [0, 10, -10, 0] }}
        transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
        className="text-5xl"
      >
        🚧
      </motion.div>
      <div>
        <h2 className="text-xl font-black text-neutral-900">{title}</h2>
        <p className="text-sm text-gray-400 mt-2">هذه الصفحة قيد التطوير — Phase 2</p>
      </div>
    </div>
  )
}

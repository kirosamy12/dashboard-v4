import { motion, AnimatePresence } from 'framer-motion'

const VARIANTS = {
  danger:  { btn: 'bg-red-600    hover:bg-red-700    text-white', icon: '🗑️', iconBg: 'bg-red-100' },
  warning: { btn: 'bg-amber-500  hover:bg-amber-600  text-white', icon: '⚠️', iconBg: 'bg-amber-100' },
  info:    { btn: 'bg-[#18191d]  hover:bg-black      text-white', icon: 'ℹ️', iconBg: 'bg-blue-100'  },
}

export default function ConfirmModal({
  open, title, message,
  confirmLabel = 'تأكيد', cancelLabel = 'إلغاء',
  variant = 'danger', loading = false,
  onConfirm, onCancel,
}) {
  const cfg = VARIANTS[variant] || VARIANTS.info

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={onCancel}
        >
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={e => e.stopPropagation()}
            className="relative z-10 bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm space-y-4"
          >
            <div className="flex flex-col items-center gap-3 text-center">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl ${cfg.iconBg}`}>
                {cfg.icon}
              </div>
              <div>
                <h3 className="text-base font-black text-neutral-900">{title}</h3>
                {message && <p className="text-sm text-gray-500 mt-1 leading-relaxed">{message}</p>}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={onCancel}
                disabled={loading}
                className="flex-1 h-10 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                onClick={onConfirm}
                disabled={loading}
                className={`flex-1 h-10 rounded-xl text-sm font-bold transition-colors disabled:opacity-60 flex items-center justify-center gap-2 ${cfg.btn}`}
              >
                {loading
                  ? <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> جاري...</>
                  : confirmLabel
                }
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

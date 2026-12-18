import { createContext, useContext, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const ToastContext = createContext(null)

function ToastIcon({ type }) {
  if (type === 'success') return <span className="text-green-500 text-lg">✓</span>
  if (type === 'error')   return <span className="text-red-500 text-lg">✕</span>
  if (type === 'warning') return <span className="text-amber-500 text-lg">⚠</span>
  return <span className="text-blue-500 text-lg">ℹ</span>
}

const COLORS = {
  success: 'border-green-200 bg-green-50',
  error:   'border-red-200   bg-red-50',
  warning: 'border-amber-200 bg-amber-50',
  info:    'border-blue-200  bg-blue-50',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const show = useCallback(({ type = 'info', message, duration = 3500 }) => {
    const id = Date.now() + Math.random()
    setToasts(prev => [...prev, { id, type, message }])
    if (duration > 0) setTimeout(() => dismiss(id), duration)
    return id
  }, [])

  const dismiss = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ show, dismiss }}>
      {children}

      {/* Toast container — top-left for RTL */}
      <div className="fixed top-4 left-4 z-[9999] flex flex-col gap-2 pointer-events-none w-80">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: -40, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -40, scale: 0.95 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg ${COLORS[toast.type]}`}
            >
              <ToastIcon type={toast.type} />
              <p className="text-sm font-medium text-neutral-800 flex-1 text-right">{toast.message}</p>
              <button
                onClick={() => dismiss(toast.id)}
                className="text-gray-400 hover:text-gray-600 transition-colors shrink-0 text-xs mt-0.5"
              >✕</button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  const { show, dismiss } = ctx
  return {
    success: (msg, dur)  => show({ type: 'success', message: msg, duration: dur }),
    error:   (msg, dur)  => show({ type: 'error',   message: msg, duration: dur ?? 5000 }),
    warning: (msg, dur)  => show({ type: 'warning', message: msg, duration: dur }),
    info:    (msg, dur)  => show({ type: 'info',    message: msg, duration: dur }),
    dismiss,
  }
}

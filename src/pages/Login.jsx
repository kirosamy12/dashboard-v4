import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAdminAuth } from '../context/AdminAuthContext'

export default function AdminLogin() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const { login } = useAdminAuth()

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  const from = location.state?.from?.pathname || '/overview'

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !password) { setError('أدخل الإيميل وكلمة المرور'); return }
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message || 'حدث خطأ، حاول مرة أخرى')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4" dir="rtl">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        {/* Card */}
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8 space-y-7">

          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-14 h-14 bg-[#18191d] rounded-2xl flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-xl font-black">M</span>
            </div>
            <h1 className="text-2xl font-black text-neutral-900">لوحة التحكم</h1>
            <p className="text-sm text-gray-400">سجّل دخولك للمتابعة</p>
          </div>

          {/* Demo credentials */}
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3.5 text-xs text-right space-y-1.5">
            <p className="font-bold text-blue-800 mb-2">بيانات تجريبية:</p>
            {[
              { role: 'Super Admin', email: 'super@musc-store.com', password: 'SuperAdmin@123' },
            ].map(u => (
              <button key={u.email}
                onClick={() => { setEmail(u.email); setPassword(u.password) }}
                className="w-full flex items-center justify-between bg-white hover:bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 transition-colors"
              >
                <span className="text-blue-500 font-mono text-[11px]">{u.password}</span>
                <span className="font-semibold text-blue-900">{u.role} — {u.email}</span>
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700 block text-right">الإيميل</label>
              <input
                type="email" dir="ltr" value={email}
                onChange={e => { setEmail(e.target.value); setError('') }}
                placeholder="admin@musc.com"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-left placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700 block text-right">كلمة المرور</label>
              <div className="relative">
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {showPass
                      ? <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/>
                      : <><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></>}
                  </svg>
                </button>
                <input
                  type={showPass ? 'text' : 'password'} dir="ltr" value={password}
                  onChange={e => { setPassword(e.target.value); setError('') }}
                  placeholder="••••••••"
                  className="w-full border border-gray-200 rounded-xl px-4 pl-10 py-2.5 text-sm text-left placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
                />
              </div>
            </div>

            {/* Error */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-xs text-red-600 font-semibold text-right"
              >
                {error}
              </motion.div>
            )}

            {/* Submit */}
            <motion.button
              type="submit" disabled={loading}
              whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 300, damping: 18 }}
              className="w-full h-12 bg-[#18191d] text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 disabled:opacity-60 hover:bg-black transition-colors"
            >
              {loading
                ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> جاري الدخول...</>
                : 'تسجيل الدخول'
              }
            </motion.button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          <a href="http://localhost:5173" className="hover:text-neutral-600 transition-colors">← العودة للمتجر</a>
        </p>
      </motion.div>
    </div>
  )
}

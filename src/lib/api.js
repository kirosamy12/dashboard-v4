import axios from 'axios'

// ── Base URL: Vercel في الـ production، localhost في الـ development ──────────
const BASE_URL = import.meta.env.VITE_API_URL || 
  (import.meta.env.DEV ? 'http://localhost:3000/api' : 'https://muscback-64rn.vercel.app/api')

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

// ── Request: أضف token تلقائياً ───────────────────────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ── Response: normalize الـ response وتعامل مع الأخطاء ────────────────────────
api.interceptors.response.use(
  (response) => response.data,   // return { success, data, pagination } directly
  (error) => {
    const errData = error.response?.data?.error
    const msg     = errData?.message || 'حدث خطأ، حاول مرة أخرى'
    const fields  = errData?.fields  || null
    const code    = error.response?.status

    if (code === 401) {
      localStorage.removeItem('admin_token')
      localStorage.removeItem('admin_user')
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login'
      }
    }

    // طباعة التفاصيل في الـ console دايماً
    if (errData) {
      console.error('API Error:', {
        status:  code,
        code:    errData.code,
        message: msg,
        fields,
        url:     error.config?.url,
        method:  error.config?.method?.toUpperCase(),
      })
    }

    const err = new Error(
      fields
        ? `${msg}\n${Object.entries(fields).map(([k, v]) => `  • ${k}: ${v}`).join('\n')}`
        : msg
    )
    err.fields  = fields
    err.apiCode = errData?.code
    return Promise.reject(err)
  }
)

export default api

// ── Helper للـ fetch requests (upload/export) اللي بتستخدم fetch مباشرة ────────
export const API_BASE = BASE_URL.replace('/api', '')

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('admin_token')
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })
  return res
}

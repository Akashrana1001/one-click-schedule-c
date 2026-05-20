import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
  headers: { 'Content-Type': 'application/json' },
})

// Attach Clerk JWT to every request
api.interceptors.request.use(async (config) => {
  try {
    // window.__clerk is set by ClerkProvider
    const token = await window.Clerk?.session?.getToken()
    if (token) config.headers.Authorization = `Bearer ${token}`
  } catch {
    // No active session — request proceeds without auth header
  }
  return config
})

// Unwrap { success, data } envelope
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.error || error.message || 'Request failed'
    return Promise.reject(new Error(message))
  },
)

export default api

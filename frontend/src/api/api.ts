import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// ============ Request Interceptors ============

// Auth token interceptor
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('auth_token')
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ============ Response Interceptors ============

// Error normalization
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    const message = error.response?.data?.message || error.message || '请求失败'

    // 401 未授权
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token')
      // 可以在这里触发重新登录逻辑
      console.warn('未授权，请重新登录')
    }

    // 4xx 客户端错误
    if (error.response?.status && error.response.status >= 400 && error.response.status < 500) {
      console.error(`客户端错误 ${error.response.status}:`, message)
    }

    // 5xx 服务器错误
    if (error.response?.status && error.response.status >= 500) {
      console.error(`服务器错误 ${error.response.status}:`, message)
    }

    // 网络错误
    if (!error.response) {
      console.error('网络错误，请检查网络连接')
    }

    return Promise.reject(error)
  }
)

export default api

import { authService } from '../features/auth/services/authService.js'
import { API_ORIGIN } from '../services/config.js'
import { getSessionToken, clearSession } from '../services/session.js'
// Client for Vehicle_Tracking_BE (/api/v2). In dev, Vite proxies /api to the backend;
// VITE_API_BASE_URL points elsewhere (the backend must then allow this origin in CORS_ORIGINS).
const baseUrl = API_ORIGIN

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export const getToken = getSessionToken

function errorMessage(status, payload) {
  const detail = payload?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map((item) => item.message || String(item)).join('; ')
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
  return `Máy chủ trả về lỗi ${status}.`
}

let onUnauthorized = () => {}
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

/** Authenticated request; returns parsed JSON, a Blob when `blob` is set, or null for 204. */
export async function request(path, { method = 'GET', body, blob = false } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'
  let response
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Không kết nối được máy chủ backend. Kiểm tra API đã chạy chưa.')
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    if (response.status === 401 && path !== '/api/v2/auth/login') {
      clearSession()
      window.dispatchEvent(new Event('auth:unauthorized'))
      onUnauthorized()
    }
    throw new ApiError(response.status, errorMessage(response.status, payload))
  }
  if (response.status === 204) return null
  return blob ? response.blob() : response.json()
}

export async function login(email, password) {
  await authService.login({ identifier: email, password, rememberDevice: false })
  return request('/api/v2/auth/me')
}

export async function currentUser() {
  return getToken() ? request('/api/v2/auth/me') : null
}

export async function logout() { await authService.logout() }

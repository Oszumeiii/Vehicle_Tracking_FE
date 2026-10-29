import { API_BASE_URL, API_ORIGIN } from '../services/config.js'
import { clearSession, getSessionToken } from '../services/session.js'

/**
 * The single HTTP client for Vehicle_Tracking_BE.
 * Paths starting with /api/ or /health go to the backend origin; other relative paths are under /api/v2.
 */
export class ApiError extends Error {
  constructor(status, message, payload = null) {
    super(message)
    this.status = status
    this.payload = payload
  }
}

export function resolveUrl(path) {
  if (/^https?:\/\//.test(path)) return path
  if (path.startsWith('/api/') || path.startsWith('/health')) return `${API_ORIGIN}${path}`
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function authHeader() {
  const token = getSessionToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function errorMessage(status, payload) {
  const detail = payload?.detail ?? payload?.message
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map((item) => item?.message || String(item)).join('; ')
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.'
  if (status === 404) return 'Không tìm thấy dữ liệu yêu cầu.'
  return `Máy chủ trả về lỗi ${status}.`
}

/**
 * Authenticated request. `body` may be a plain object (sent as JSON), a JSON string or FormData.
 * Returns parsed JSON, a Blob when `blob` is set, or null for 204.
 */
export async function http(path, { method = 'GET', body, blob = false, headers = {}, signal } = {}) {
  const finalHeaders = { ...authHeader(), ...headers }
  let payload = body
  if (body !== undefined && body !== null && !(body instanceof FormData)) {
    if (typeof body !== 'string') payload = JSON.stringify(body)
    if (!finalHeaders['Content-Type']) finalHeaders['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(resolveUrl(path), { method, headers: finalHeaders, body: payload, signal })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError(0, 'Không kết nối được máy chủ backend. Kiểm tra API đã chạy chưa.')
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null)
    if (response.status === 401 && !path.endsWith('/auth/login')) {
      clearSession()
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('auth:unauthorized'))
    }
    throw new ApiError(response.status, errorMessage(response.status, data), data)
  }
  if (response.status === 204) return null
  if (blob) return response.blob()
  const text = await response.text()
  return text ? JSON.parse(text) : null
}

/** URL usable in <img>/<video> tags, which cannot send headers: the backend also accepts ?token=. */
export function tokenUrl(path) {
  const url = resolveUrl(path)
  const token = getSessionToken()
  if (!token) return url
  return `${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`
}

/** Fetches a protected file and returns an object URL (caller revokes it). */
export async function objectUrl(path) {
  return URL.createObjectURL(await http(path, { blob: true }))
}

/** Fetches a protected file and saves it under `filename`. */
export async function downloadFile(path, filename) {
  const url = await objectUrl(path)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

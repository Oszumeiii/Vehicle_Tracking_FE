/**
 * Centralized API Client for NestJS Backend (v2)
 */

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v2'
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v[12]\/?$/, '')

export function getAuthToken() {
  try {
    const raw =
      localStorage.getItem('vais_forensic_auth_session') ||
      sessionStorage.getItem('vais_forensic_auth_session')
    if (raw) {
      const session = JSON.parse(raw)
      const token = session.token || session.access_token || null
      if (token && token.startsWith('OFFLINE-AUTH-')) {
        localStorage.removeItem('vais_forensic_auth_session')
        sessionStorage.removeItem('vais_forensic_auth_session')
        return null
      }
      return token
    }
  } catch {}
  return null
}

export function getAuthHeader() {
  const token = getAuthToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function apiRequest(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`
  const headers = {
    ...getAuthHeader(),
    ...options.headers,
  }

  // Don't set Content-Type for FormData
  if (!(options.body instanceof FormData) && !headers['Content-Type'] && options.body) {
    headers['Content-Type'] = 'application/json'
  }

  const res = await fetch(url, {
    ...options,
    headers,
  })

  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('vais_forensic_auth_session')
      sessionStorage.removeItem('vais_forensic_auth_session')
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth:unauthorized'))
      }
    }
    let errorDetail = `Yêu cầu thất bại với mã lỗi ${res.status}`
    try {
      const data = await res.json()
      errorDetail = data.detail || data.message || errorDetail
    } catch {}
    const error = new Error(errorDetail)
    error.status = res.status
    throw error
  }

  if (res.status === 204) return null
  return await res.json()
}

export async function fetchAuthenticatedBlob(url) {
  if (!url) return null
  try {
    const fullUrl = url.startsWith('http') ? url : `${API_ORIGIN}${url}`
    const res = await fetch(fullUrl, { headers: getAuthHeader() })
    if (!res.ok) return fullUrl
    const blob = await res.blob()
    return URL.createObjectURL(blob)
  } catch {
    return url
  }
}

export async function downloadPlateImage(imageUrl, plateText = 'bien_so') {
  if (!imageUrl) {
    alert('Không tìm thấy ảnh biển số để tải xuống.')
    return
  }
  const cleanName = (plateText || 'plate').replace(/[^a-zA-Z0-9]/g, '_')
  const filename = `bien_so_${cleanName}.jpg`
  try {
    const fullUrl = imageUrl.startsWith('http') ? imageUrl : `${API_ORIGIN}${imageUrl}`
    const res = await fetch(fullUrl, { headers: getAuthHeader() })
    if (!res.ok) throw new Error('Download failed')
    const blob = await res.blob()
    const blobUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = blobUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
  } catch {
    const link = document.createElement('a')
    link.href = imageUrl
    link.download = filename
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
}

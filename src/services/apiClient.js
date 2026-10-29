/**
 * FinalV1 API helpers, now thin wrappers over src/lib/http.js (kept until the services move to src/api).
 */

import { API_BASE_URL, API_ORIGIN } from './config.js'
import { getSessionToken } from './session.js'
import { authHeader, downloadFile, http, objectUrl } from '../lib/http.js'
export { API_BASE_URL, API_ORIGIN }
export const getAuthToken = getSessionToken
export const getAuthHeader = authHeader

export function apiRequest(endpoint, options = {}) {
  return http(endpoint, options)
}

export async function fetchAuthenticatedBlob(url) {
  if (!url) return null
  try {
    return await objectUrl(url)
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
    await downloadFile(imageUrl, filename)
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

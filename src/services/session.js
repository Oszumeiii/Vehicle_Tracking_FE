import { clearAssetToken } from './assetToken.js'

export const SESSION_KEY = 'vais_forensic_auth_session'
export function clearSession() {
  clearAssetToken()
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem('vehicle-tracking.token')
}
export function readSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw)
    const token = session.token || session.access_token
    if (!token || token.startsWith('OFFLINE-AUTH-') || !Number.isFinite(session.expiresAt) || Date.now() >= session.expiresAt) {
      clearSession()
      return null
    }
    return { ...session, token }
  } catch { return null }
}
export function getSessionToken() { return readSession()?.token || null }

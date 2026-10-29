import { authService } from '../features/auth/services/authService.js'
import { getSessionToken } from '../services/session.js'
import { ApiError, http } from '../lib/http.js'
// Live/labelling client, now a thin wrapper over src/lib/http.js (kept until those screens move to src/api).

export { ApiError }

export const getToken = getSessionToken

/** Authenticated request; returns parsed JSON, a Blob when `blob` is set, or null for 204. */
export function request(path, { method = 'GET', body, blob = false } = {}) {
  return http(path, { method, body, blob })
}

export async function login(email, password) {
  await authService.login({ identifier: email, password, rememberDevice: false })
  return request('/api/v2/auth/me')
}

export async function currentUser() {
  return getToken() ? request('/api/v2/auth/me') : null
}

export async function logout() { await authService.logout() }

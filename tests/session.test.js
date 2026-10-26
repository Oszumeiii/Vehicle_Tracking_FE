import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { SESSION_KEY, getSessionToken } from '../src/services/session.js'
import { authService } from '../src/features/auth/services/authService.js'
import { apiRequest } from '../src/services/apiClient.js'
import { request } from '../src/api/client.js'

function storage() {
  const values = new Map()
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) }
}

beforeEach(() => {
  globalThis.localStorage = storage()
  globalThis.sessionStorage = storage()
  globalThis.window = new EventTarget()
})

test('expired sessions clear without recursively logging out', () => {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token: 'expired', expiresAt: Date.now() - 1 }))
  assert.equal(authService.getCurrentSession(), null)
  assert.equal(localStorage.getItem(SESSION_KEY), null)
})

test('live and FinalV1 API clients share one authenticated session', async () => {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: 'current', expiresAt: Date.now() + 60000 }))
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return new Response(JSON.stringify({ items: [] }), { headers: { 'Content-Type': 'application/json' } })
  }
  await apiRequest('/recognition-results')
  await request('/api/v2/stream-sources')
  assert.deepEqual(calls.map(({ url }) => url), ['/api/v2/recognition-results', '/api/v2/stream-sources'])
  assert.ok(calls.every(({ options }) => options.headers.Authorization === 'Bearer current'))
})

test('logging in replaces a remembered session and logout revokes the new token once', async () => {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token: 'old', expiresAt: Date.now() + 60000 }))
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    const value = url.endsWith('/login') ? { access_token: 'new', expires_at: new Date(Date.now() + 60000).toISOString() } : { id: 'u1', role: 'user', email: 'test@example.com' }
    return new Response(JSON.stringify(value))
  }
  await authService.login({ identifier: 'test@example.com', password: 'password', rememberDevice: false })
  assert.equal(getSessionToken(), 'new')
  assert.equal(localStorage.getItem(SESSION_KEY), null)
  await authService.logout()
  assert.equal(getSessionToken(), null)
  assert.equal(calls.filter(({ url }) => url.endsWith('/logout')).length, 1)
  assert.equal(calls.at(-1).options.headers.Authorization, 'Bearer new')
})

test('a live API 401 clears the shared session and notifies the application', async () => {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: 'current', expiresAt: Date.now() + 60000 }))
  let notified = false
  window.addEventListener('auth:unauthorized', () => { notified = true })
  globalThis.fetch = async () => new Response('{}', { status: 401 })
  await assert.rejects(request('/api/v2/stream-sources'), (error) => error.status === 401)
  assert.equal(getSessionToken(), null)
  assert.equal(notified, true)
})

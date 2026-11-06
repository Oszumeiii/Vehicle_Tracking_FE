import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { assetTokenDue, clearAssetToken, currentAssetToken, ensureAssetToken, withAssetToken } from '../src/services/assetToken.js'
import { SESSION_KEY, clearSession } from '../src/services/session.js'
import { refreshAssetToken, tokenUrl } from '../src/lib/http.js'

function storage() {
  const values = new Map()
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) }
}

const HOUR = 3600000
const issue = (token, start) => async () => ({ asset_token: token, expires_at: new Date(start + HOUR).toISOString() })

beforeEach(() => {
  globalThis.localStorage = storage()
  globalThis.sessionStorage = storage()
  globalThis.window = new EventTarget()
  clearAssetToken()
})

test('an asset token belongs to its session and is refreshed at half of its life', async () => {
  const start = 1_800_000_000_000
  let calls = 0
  const fetchToken = async (...args) => { calls += 1; return issue('a.1.sig', start)(...args) }
  assert.equal(await ensureAssetToken('bearer-1', fetchToken, () => start), 'a.1.sig')
  assert.equal(currentAssetToken('bearer-1', start + 10 * 60000), 'a.1.sig')
  assert.equal(currentAssetToken('bearer-2', start), null, 'another session never gets it')
  assert.equal(assetTokenDue('bearer-1', start + 29 * 60000), false)
  assert.equal(assetTokenDue('bearer-1', start + 31 * 60000), true)
  await ensureAssetToken('bearer-1', fetchToken, () => start + 10 * 60000)
  assert.equal(calls, 1, 'still fresh: no new request')
  assert.equal(currentAssetToken('bearer-1', start + HOUR), null, 'expired')
})

test('concurrent refreshes share one request', async () => {
  let calls = 0
  const fetchToken = async () => { calls += 1; return { asset_token: 't', expires_at: new Date(Date.now() + HOUR).toISOString() } }
  await Promise.all([ensureAssetToken('s', fetchToken), ensureAssetToken('s', fetchToken), ensureAssetToken('s', fetchToken)])
  assert.equal(calls, 1)
})

test('withAssetToken keeps existing query strings', () => {
  assert.equal(withAssetToken('/a', null), '/a')
  assert.equal(withAssetToken('/a', 'x.1.y'), '/a?asset_token=x.1.y')
  assert.equal(withAssetToken('/a?b=1', 'x'), '/a?b=1&asset_token=x')
})

test('media URLs carry the asset token, never the bearer token, and logout drops it', async () => {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: 'bearer-secret', expiresAt: Date.now() + HOUR }))
  assert.equal(tokenUrl('/media/m1/content'), '/api/v2/media/m1/content')
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return new Response(JSON.stringify({ asset_token: 'sess.1900000000.sig', expires_at: new Date(Date.now() + HOUR).toISOString() }), { headers: { 'Content-Type': 'application/json' } })
  }
  await refreshAssetToken()
  assert.equal(calls[0].url, '/api/v2/auth/asset-token')
  assert.equal(calls[0].options.method, 'POST')
  assert.equal(calls[0].options.headers.Authorization, 'Bearer bearer-secret')
  const url = tokenUrl('/media/m1/content')
  assert.equal(url, '/api/v2/media/m1/content?asset_token=sess.1900000000.sig')
  assert.ok(!url.includes('bearer-secret'))
  clearSession()
  assert.equal(tokenUrl('/media/m1/content'), '/api/v2/media/m1/content')
})

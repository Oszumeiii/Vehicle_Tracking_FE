import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { SESSION_KEY } from '../src/services/session.js'
import { ApiError, http, resolveUrl, tokenUrl } from '../src/lib/http.js'
import { editDistance, normalizePlate, plateMatch } from '../src/lib/plate.js'
import { errorMessage } from '../src/lib/errorMessages.js'

function storage() {
  const values = new Map()
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) }
}

beforeEach(() => {
  globalThis.localStorage = storage()
  globalThis.sessionStorage = storage()
  globalThis.window = new EventTarget()
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: 'tok', expiresAt: Date.now() + 60000 }))
})

test('relative paths go under /api/v2, absolute API and health paths stay as they are', () => {
  assert.equal(resolveUrl('/recognition-jobs'), '/api/v2/recognition-jobs')
  assert.equal(resolveUrl('/api/v2/stream-sources'), '/api/v2/stream-sources')
  assert.equal(resolveUrl('/health/ready'), '/health/ready')
  assert.equal(tokenUrl('/media/m1/content'), '/api/v2/media/m1/content?token=tok')
})

test('object bodies are sent as JSON and 204 returns null', async () => {
  let seen
  globalThis.fetch = async (url, options) => {
    seen = options
    return new Response(null, { status: 204 })
  }
  assert.equal(await http('/watchlist', { method: 'POST', body: { plate: '51A12345' } }), null)
  assert.equal(seen.body, '{"plate":"51A12345"}')
  assert.equal(seen.headers['Content-Type'], 'application/json')
  assert.equal(seen.headers.Authorization, 'Bearer tok')
})

test('backend detail becomes the error message; network failures become status 0', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ detail: 'Pipeline chưa sẵn sàng' }), { status: 409 })
  await assert.rejects(http('/recognition-jobs'), (error) => error instanceof ApiError && error.status === 409 && error.message === 'Pipeline chưa sẵn sàng')
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch') }
  await assert.rejects(http('/media'), (error) => error.status === 0)
})

test('plates match exactly or one character off after normalising', () => {
  assert.equal(normalizePlate(' 51a-123.45 '), '51A12345')
  assert.equal(editDistance('51A12345', '51A12346'), 1)
  assert.equal(plateMatch('51A-123.45', '51a12345'), 'exact')
  assert.equal(plateMatch('51A12346', '51A12345'), 'near')
  assert.equal(plateMatch('30F99999', '51A12345'), null)
})

test('backend errors are shown in Vietnamese; unknown details stay as they are', () => {
  assert.equal(errorMessage(401, { detail: 'Invalid email or password.' }), 'Email hoặc mật khẩu không đúng.')
  assert.equal(
    errorMessage(429, { detail: 'Too many failed sign-ins. Try again in 15 min.' }),
    'Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.',
  )
  assert.equal(errorMessage(404, { detail: 'Stream source not found.' }), 'Không tìm thấy dữ liệu yêu cầu.')
  assert.equal(errorMessage(409, { detail: 'Pipeline chưa sẵn sàng' }), 'Pipeline chưa sẵn sàng')
  assert.equal(
    errorMessage(422, { detail: [{ path: ['limit'], message: 'Too big' }, { path: ['email'], message: 'Invalid' }] }),
    'Dữ liệu không hợp lệ ở trường: limit, email.',
  )
  assert.equal(errorMessage(413, null), 'Dữ liệu gửi lên quá lớn.')
  assert.equal(errorMessage(502, null), 'Máy chủ gặp lỗi. Vui lòng thử lại sau.')
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alertHeadline, dateInput, entryChanges, entryForm, expiryFromDate, expiryText, newEntry } from '../src/lib/watchlist.js'
import { channelName, deliveryChannel, deliveryError } from '../src/lib/notifications.js'

const NOW = new Date(2026, 10, 24, 9, 0, 0).getTime() // 24/11/2026 09:00 local time

test('an expiry date means the end of that local day and must not be over', () => {
  const expires = expiryFromDate('2026-11-30', NOW)
  assert.equal(dateInput(expires), '2026-11-30')
  assert.equal(new Date(expires).getHours(), 23)
  assert.equal(expiryFromDate('', NOW), null)
  assert.ok(expiryFromDate('2026-11-24', NOW), 'today still counts')
  assert.throws(() => expiryFromDate('2026-11-23', NOW), /từ hôm nay/)
  assert.throws(() => expiryFromDate('30/11/2026', NOW), /không hợp lệ/)
})

test('expiry text says how long an entry still alerts', () => {
  assert.equal(expiryText({ expires_at: null }, NOW), 'Không hết hạn')
  assert.equal(expiryText({ expires_at: new Date(NOW + 3 * 86_400_000 - 1000).toISOString() }, NOW), 'Còn 3 ngày')
  assert.equal(expiryText({ expires_at: new Date(NOW + 3_600_000).toISOString() }, NOW), 'Hết hạn hôm nay')
  assert.equal(expiryText({ expires_at: new Date(NOW - 1000).toISOString() }, NOW), 'Đã hết hạn')
  assert.equal(expiryText({ expires_at: new Date(NOW + 86_400_000 * 9).toISOString(), expired: true }, NOW), 'Đã hết hạn')
})

test('new entries and edits send only what the form says (sharing only for admins)', () => {
  const form = { plate: 'ABC1234', note: '  vụ 12 ', reason: 'stolen', priority: 'high', expires: '2026-12-01', shared: true }
  assert.deepEqual(newEntry(form, { canShare: false, now: NOW }), {
    plate: 'ABC1234', reason: 'stolen', priority: 'high', note: 'vụ 12', expires_at: expiryFromDate('2026-12-01', NOW),
  })
  assert.equal(newEntry(form, { canShare: true, now: NOW }).shared, true)
  assert.deepEqual(newEntry({ plate: 'X1' }, { now: NOW }), { plate: 'X1', reason: 'other', priority: 'normal' })

  const entry = { plate: 'ABC1234', note: 'vụ 12', reason: 'stolen', priority: 'high', expires_at: expiryFromDate('2026-12-01', NOW), shared: false }
  assert.deepEqual(entryChanges(entry, entryForm(entry), { canShare: true, now: NOW }), {}, 'an untouched form changes nothing')
  assert.deepEqual(
    entryChanges(entry, { ...entryForm(entry), priority: 'low', expires: '', note: '' }, { canShare: false, now: NOW }),
    { note: null, priority: 'low', expires_at: null },
  )
  assert.deepEqual(entryChanges(entry, { ...entryForm(entry), shared: true }, { canShare: false, now: NOW }), {})
  assert.deepEqual(entryChanges(entry, { ...entryForm(entry), shared: true }, { canShare: true, now: NOW }), { shared: true })
  assert.deepEqual(entryForm(null), { plate: '', note: '', reason: 'other', priority: 'normal', expires: '', shared: false })
})

test('alert banners and channels are named in Vietnamese', () => {
  assert.equal(alertHeadline({ priority: 'high', reason: 'stolen' }), 'Mức cao · Xe mất cắp')
  assert.equal(alertHeadline({ priority: 'normal', reason: 'other' }), 'Mức thường')
  assert.equal(alertHeadline({ plate: 'ABC' }), null, 'events from before priorities')
  assert.equal(channelName({ kind: 'telegram', label: '@tuan', target: '555' }), 'Telegram @tuan')
  assert.equal(channelName({ kind: 'telegram', label: null, target: '555' }), 'Telegram 555')
  assert.equal(channelName({ kind: 'webhook', label: 'Trung tâm', target: 'https://hooks.example/a?b=1' }), 'Webhook Trung tâm (hooks.example)')
  assert.equal(channelName({ kind: 'webhook', label: null, target: 'https://hooks.example/a' }), 'Webhook hooks.example')
  assert.equal(deliveryChannel({ channel_kind: 'telegram', channel_label: '@tuan' }), 'Telegram @tuan')
  assert.equal(deliveryChannel({ channel_kind: 'webhook', channel_label: null }), 'Webhook')
  assert.equal(deliveryError('Telegram: Forbidden: bot was blocked by the user'), 'người nhận đã chặn hoặc xóa bot')
  assert.equal(deliveryError('The webhook answered HTTP 503.'), 'máy nhận webhook đang lỗi')
  assert.equal(deliveryError('The webhook is unreachable: ECONNREFUSED'), 'không kết nối được tới nơi nhận')
  assert.equal(deliveryError('something new'), 'something new')
  assert.equal(deliveryError(null), '')
})

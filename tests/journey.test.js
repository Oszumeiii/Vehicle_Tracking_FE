import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanPlate, distanceText, formatDistance, formatGap, headingText, journeyPath, legText, legWarning, locationBody, pathPositions } from '../src/lib/journey.js'
import { auditActionLabel, auditDetail } from '../src/lib/auditText.js'

test('journey queries use the plate as stored and only the filters given', () => {
  assert.equal(cleanPlate(' 43a-123.45 '), '43A12345')
  assert.equal(journeyPath('43A-123.45'), '/api/v2/plates/43A12345/journey')
  assert.equal(
    journeyPath('43a12345', { fuzzy: true, from: '2026-03-01T10:00:00Z' }),
    '/api/v2/plates/43A12345/journey?match=fuzzy&captured_from=2026-03-01T10%3A00%3A00.000Z',
  )
})

test('legs read as gap, distance and speed, with the reason when implausible', () => {
  assert.equal(formatGap(42), '42 giây')
  assert.equal(formatGap(300), '5 phút')
  assert.equal(formatGap(7500), '2 giờ 5 phút')
  assert.equal(formatGap(90000), '1 ngày 1 giờ')
  assert.equal(formatDistance(850), '850 m')
  assert.equal(formatDistance(2716), '2,7 km')
  assert.equal(formatDistance(null), null)
  const ok = { gap_seconds: 300, distance_m: 2716, speed_kmh: 32.6, implausible: false, reasons: [] }
  assert.equal(legText(ok), '+5 phút · 2,7 km · 33 km/h')
  assert.equal(legWarning(ok), '')
  const fast = { gap_seconds: 60, distance_m: 23000, speed_kmh: 1380, implausible: true, reasons: ['too_fast'] }
  assert.equal(legText(fast), '+1 phút · 23 km · 1.380 km/h')
  assert.equal(legWarning(fast), 'tốc độ vô lý')
  const overlap = { gap_seconds: -5, distance_m: null, speed_kmh: null, implausible: true, reasons: ['overlap'] }
  assert.equal(legText(overlap), 'trùng 5 giây · chưa rõ khoảng cách')
  assert.equal(legWarning(overlap), 'hai camera thấy cùng lúc')
  assert.equal(distanceText(0), '')
  assert.equal(distanceText(1), 'khác 1 ký tự')
})

test('map positions skip cameras without a location; headings name a direction', () => {
  const at = (location) => ({ camera: { location } })
  assert.deepEqual(pathPositions([at({ latitude: 1, longitude: 2 }), at(null), at({ latitude: 3, longitude: 4 })]), [[1, 2], [3, 4]])
  assert.equal(headingText(0), 'Bắc')
  assert.equal(headingText(95), 'Đông')
  assert.equal(headingText(350), 'Bắc')
  assert.equal(headingText(null), '')
})

test('an edited location becomes the API body, or null until both coordinates exist', () => {
  assert.equal(locationBody(null), null)
  assert.equal(locationBody({ latitude: 16.05, longitude: null }), null)
  assert.deepEqual(locationBody({ latitude: '16.05', longitude: 108.2, name: '  ', heading: '' }), { latitude: 16.05, longitude: 108.2 })
  assert.deepEqual(locationBody({ latitude: 16.05, longitude: 108.2, name: ' Cầu Rồng ', heading: 90.4 }), {
    latitude: 16.05,
    longitude: 108.2,
    name: 'Cầu Rồng',
    heading: 90,
  })
})

test('audit entries read in Vietnamese', () => {
  assert.equal(auditActionLabel('journey.view'), 'Xem hành trình')
  assert.equal(auditActionLabel('something.new'), 'something.new')
  assert.equal(auditDetail({ action: 'results.search', details: { plate: '43A12345', match: 'fuzzy' } }), 'biển 43A12345 (gần đúng)')
  assert.equal(
    auditDetail({ action: 'auth.login_failed', details: { email: 'a@b.test', reason: 'throttled' } }),
    'a@b.test · bị chặn tạm vì thử sai nhiều lần',
  )
  assert.equal(
    auditDetail({ action: 'user.update', details: { email: 'u@b.test', changed: ['is_active', 'password'] } }),
    'u@b.test · đổi trạng thái, mật khẩu',
  )
  assert.equal(auditDetail({ action: 'camera.update', details: { name: 'Cổng A', changed: ['location'] } }), '"Cổng A" · đổi vị trí')
  assert.equal(auditDetail({ action: 'journey.view', details: { plate: '43A12345', match: 'exact', sightings: 3 } }), 'biển 43A12345 · 3 điểm')
  assert.equal(auditDetail({ action: 'auth.logout', details: {} }), '')
})

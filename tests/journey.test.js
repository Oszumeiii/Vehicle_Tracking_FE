import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_CENTER, cleanPlate, distanceText, formatDistance, formatGap, headingText, isMercosulPair, isoToZoned, journeyPath, zonedTime, legText, legWarning, locationBody, matchBadge, matchText, pathPositions, zonedClock, zonedToIso } from '../src/lib/journey.js'
import { auditActionLabel, auditDetail } from '../src/lib/auditText.js'

test('journey queries use the plate as stored and only the filters given', () => {
  assert.equal(cleanPlate(' abc-1d23 '), 'ABC1D23')
  assert.equal(journeyPath('QJK-0C77'), '/api/v2/plates/QJK0C77/journey')
  assert.equal(
    journeyPath('qjk0c77', { fuzzy: true, sources: 'upload', from: '2026-03-01T10:00:00Z' }),
    '/api/v2/plates/QJK0C77/journey?match=fuzzy&sources=upload&captured_from=2026-03-01T10%3A00%3A00.000Z',
  )
  assert.equal(journeyPath('QJK0C77', { sources: 'all' }), '/api/v2/plates/QJK0C77/journey')
  // The map opens on Balneário Camboriú (Brazil), where the cameras are.
  assert.ok(DEFAULT_CENTER[0] < -26 && DEFAULT_CENTER[0] > -28 && DEFAULT_CENTER[1] < -48 && DEFAULT_CENTER[1] > -49)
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
  assert.equal(auditDetail({ action: 'media.update', details: { name: 'bc.mp4', changed: ['location', 'recorded_at'] } }), '"bc.mp4" · đổi vị trí, thời điểm quay')
})

test('old and Mercosul plates of one vehicle are recognised; other differences are not', () => {
  assert.equal(isMercosulPair('ABC1234', 'ABC1C34'), true)
  assert.equal(isMercosulPair('QJK-0C77', 'QJK0277'), true)
  assert.equal(isMercosulPair('ABC1234', 'ABC1D34'), false)
  assert.equal(isMercosulPair('ABC1234', 'ABD1C34'), false)
  assert.equal(isMercosulPair('ABC1C34', 'ABC1C34'), false)
  assert.equal(matchText('QJK0C77', 'QJK0277', 1), 'biển cũ ↔ Mercosul')
  assert.equal(matchText('QJK0C77', 'QJK0C7Z', 1), 'khác 1 ký tự')
})

test('with "Gần đúng" on, the searched plate is an exact match and other readings approximate', () => {
  const point = (plate, extra = {}) => ({ plate, match_distance: null, match_reason: null, match_probability: null, ...extra })
  assert.deepEqual(matchBadge('RLG9E36', point('RLG9E36', { match_distance: 0 }), true), { text: 'Khớp hoàn toàn', tone: 'success' })
  assert.deepEqual(matchBadge('rlg-9e36', point('RLG9E36'), true), { text: 'Khớp hoàn toàn', tone: 'success' })
  assert.deepEqual(matchBadge('RLG9E36', point('RLG1E36', { match_distance: 1 }), true), { text: 'Khớp gần đúng · khác 1 ký tự', tone: 'warning' })
  assert.deepEqual(
    matchBadge('RLG9E36', point('RLG9E86', { match_distance: 1, match_reason: 'alternative', match_probability: 0.2 }), true),
    { text: 'Khớp gần đúng · model phân vân', tone: 'warning' },
  )
  assert.deepEqual(matchBadge('QJK0C77', point('QJK0277', { match_distance: 1 }), true), { text: 'Khớp hoàn toàn · biển cũ ↔ Mercosul', tone: 'success' })
  // An exact search: every point is the plate, so only the other Mercosul form is pointed out.
  assert.equal(matchBadge('RLG9E36', point('RLG9E36'), false), null)
  assert.deepEqual(matchBadge('QJK0C77', point('QJK0277'), false), { text: 'Biển cũ ↔ Mercosul', tone: 'info' })
})

test('footage times are entered and shown in Brasília time by default', () => {
  assert.equal(zonedToIso('2026-03-01T11:00'), '2026-03-01T14:00:00.000Z')
  assert.equal(zonedToIso('2026-03-01T11:00:30', 'Asia/Ho_Chi_Minh'), '2026-03-01T04:00:30.000Z')
  assert.equal(zonedToIso('2026-03-01T11:00', 'UTC'), '2026-03-01T11:00:00.000Z')
  assert.equal(zonedToIso(''), null)
  assert.equal(isoToZoned('2026-03-01T14:00:05Z'), '2026-03-01T11:00:05')
  assert.equal(isoToZoned('2026-03-01T14:00:05Z', 'Asia/Ho_Chi_Minh'), '2026-03-01T21:00:05')
  assert.equal(isoToZoned(null), '')
  assert.match(zonedClock('2026-03-01T14:00:05Z'), /11:00:05/)
  assert.equal(zonedTime('2026-03-01T14:00:05Z'), '11:00:05')
  assert.equal(zonedTime('2026-03-01T14:00:05Z', 'Asia/Ho_Chi_Minh'), '21:00:05')
})

test('an upload played once stops at its end; demo files wrap around', async () => {
  const { demoTarget } = await import('../src/lib/livePlayback.js')
  const at = '2026-03-01T14:00:00.000Z'
  const later = Date.parse(at) + 30_000
  assert.equal(demoTarget({ position_seconds: 50, position_at: at, duration: 60 }, later), 20)
  assert.equal(demoTarget({ position_seconds: 50, position_at: at, duration: 60, loop: true }, later), 20)
  assert.equal(demoTarget({ position_seconds: 50, position_at: at, duration: 60, loop: false }, later), 60)
  assert.equal(demoTarget({ position_seconds: 10, position_at: at, duration: 60, loop: false }, later), 40)
})

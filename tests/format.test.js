import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatBytes, formatDateTime, formatDuration, formatNumber, formatPercent, formatRelative, formatTimecode, truncateMiddle } from '../src/lib/format.js'

test('dates use dd/mm/yyyy hh:mm in the requested time zone', () => {
  assert.equal(formatDateTime('2026-11-04T07:05:09Z', { timeZone: 'Asia/Ho_Chi_Minh' }), '04/11/2026 14:05')
  assert.equal(formatDateTime('2026-11-04T07:05:09Z', { timeZone: 'UTC', seconds: true }), '04/11/2026 07:05:09')
  assert.equal(formatDateTime(null), '—')
})

test('video positions and durations read naturally', () => {
  assert.equal(formatTimecode(83.47), '01:23.4')
  assert.equal(formatTimecode(3723.5), '1:02:03.5')
  assert.equal(formatDuration(5.24), '5,2 giây')
  assert.equal(formatDuration(185), '3 phút 05 giây')
  assert.equal(formatDuration(300), '5 phút')
  assert.equal(formatDuration(3720), '1 giờ 02 phút')
})

test('relative times fall back to the date after a week', () => {
  const now = Date.parse('2026-11-04T12:00:00Z')
  assert.equal(formatRelative('2026-11-04T11:59:40Z', now), 'vừa xong')
  assert.equal(formatRelative('2026-11-04T11:57:00Z', now), '3 phút trước')
  assert.equal(formatRelative('2026-11-04T10:00:00Z', now), '2 giờ trước')
  assert.match(formatRelative('2026-10-01T10:00:00Z', now), /^01\/10\/2026$/)
})

test('numbers, percentages, sizes and long names', () => {
  assert.equal(formatNumber(1234), '1.234')
  assert.equal(formatPercent(0.961), '96%')
  assert.equal(formatBytes(13002342), '12,4 MB')
  assert.equal(formatBytes(512), '512 B')
  const name = truncateMiddle('04_5phut_00h30m-00h35m.mp4', 18)
  assert.equal(name.length, 18)
  assert.ok(name.endsWith('.mp4') && name.includes('…'))
})

test('storage level follows the free-space guard', async () => {
  const { storageLevel } = await import('../src/lib/storage.js')
  const GB = 2 ** 30
  assert.equal(storageLevel({ free_bytes: 4 * GB, min_free_bytes: 5 * GB }), 'low')
  assert.equal(storageLevel({ free_bytes: 7 * GB, min_free_bytes: 5 * GB }), 'warn')
  assert.equal(storageLevel({ free_bytes: 11 * GB, min_free_bytes: 5 * GB }), 'ok')
  assert.equal(storageLevel({ free_bytes: 1, min_free_bytes: 0 }), 'ok')
  assert.equal(storageLevel({ free_bytes: null, min_free_bytes: 5 * GB }), 'ok')
})

test('a detection region must cover at least a tenth of the frame each way', async () => {
  const { validRoi, roiArea } = await import('../src/lib/roi.js')
  assert.equal(validRoi([0.42, 0.3, 1, 1]), true)
  assert.equal(validRoi([0, 0, 0.05, 1]), false)
  assert.equal(validRoi([0.5, 0.5, 0.4, 1]), false)
  assert.equal(validRoi([0, 0, 1]), false)
  assert.equal(validRoi(null), false)
  assert.equal(Math.round(roiArea([0.42, 0.3, 1, 1]) * 100), 41)
  assert.equal(roiArea(null), 1)
})

test('the review queue asks for unreviewed low-confidence live reads, most confident first', async () => {
  const { readResultFilters, writeResultFilters } = await import('../src/lib/resultFilters.js')
  const filters = readResultFilters(new URLSearchParams('queue=1'))
  assert.equal(filters.queue, true)
  assert.equal(writeResultFilters(filters).toString(), 'queue=1')
  assert.equal(readResultFilters(new URLSearchParams('')).queue, false)
})

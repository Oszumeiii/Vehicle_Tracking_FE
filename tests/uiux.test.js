import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { reportService } from '../src/features/reports/services/reportService.js'
import { jobProgress } from '../src/lib/jobProgress.js'
import { readDisplaySettings, SETTINGS_STORAGE_KEY } from '../src/lib/displaySettings.js'
import { reportCsv } from '../src/lib/reportCsv.js'

beforeEach(() => {
  const values = new Map()
  globalThis.localStorage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) }
  globalThis.sessionStorage = { getItem: () => null, removeItem() {} }
})

test('queued and unknown stages do not fabricate detection progress', () => {
  assert.equal(jobProgress({ status: 'queued' }).stage, 'queued')
  assert.equal(jobProgress({ status: 'queued', stage: 'detection_tracking' }).label, 'Đang chờ xử lý')
  assert.equal(jobProgress({ status: 'running', stage: 'tracking' }).label, 'Đang bám vết phương tiện')
  assert.equal(jobProgress({ status: 'running', stage: 'future-stage' }).label, 'Đang xử lý')
  assert.equal(jobProgress({ status: 'running' }).percent, undefined)
})

test('reports preserve server total, page offset, low confidence, review and capture time', async () => {
  let requested
  const item = { id: 'appearance-1', machine_text: 'ABC1234', machine_status: 'readable', confidence_status: 'low_confidence', review_status: 'corrected', captured_from: '2026-10-25T03:00:00Z' }
  globalThis.fetch = async (url) => {
    requested = new URL(url, 'http://localhost')
    return Response.json({ items: [item], total: 231 })
  }
  const page = await reportService.getCasePage({ status: 'corrected', offset: 25, limit: 25, search: 'ABC-12' })
  assert.equal(requested.searchParams.get('offset'), '25')
  assert.equal(requested.searchParams.get('review_status'), 'corrected')
  assert.equal(requested.searchParams.get('plate'), 'ABC12')
  assert.equal(page.total, 231)
  assert.equal(page.items[0].machineStatusLabel, 'Đã đọc ký tự')
  assert.equal(page.items[0].confidenceLabel, 'Tin cậy thấp')
  assert.equal(page.items[0].statusLabel, 'Đã sửa')
  assert.equal(page.items[0].timestampFormatted, new Date(item.captured_from).toLocaleString('vi-VN'))
})

test('missing timestamps stay unknown; report outages are errors rather than empty lists', async () => {
  globalThis.fetch = async () => Response.json({ items: [{ id: 'unknown' }], total: 1 })
  assert.equal((await reportService.getCasePage()).items[0].timestampFormatted, 'Chưa có thời gian ghi nhận')
  globalThis.fetch = async () => Response.json({ detail: 'Service unavailable' }, { status: 503 })
  await assert.rejects(reportService.getCases(), (error) => error.status === 503)
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch') }
  await assert.rejects(reportService.getCasePage(), (error) => error.status === 0)
})

test('display settings preserve an explicit false and reject malformed values', () => {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ topK: '10', autoplayNext: false }))
  assert.deepEqual(readDisplaySettings(), { topK: '10', autoplayNext: false })
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ topK: '9000', autoplayNext: 'no' }))
  assert.deepEqual(readDisplaySettings(), { topK: '5', autoplayNext: true })
  localStorage.setItem(SETTINGS_STORAGE_KEY, 'not json')
  assert.deepEqual(readDisplaySettings(), { topK: '5', autoplayNext: true })
})

test('CSV exports only supplied page, includes confidence and escapes filenames and formulas', () => {
  const csv = reportCsv([{ id: '1', plate: 'ABC1234', confidenceStatus: 'low_confidence', confidenceLabel: 'Tin cậy thấp', videoSource: '=HYPERLINK("example")' }])
  assert.equal(csv.charCodeAt(0), 0xFEFF)
  assert.match(csv, /Tin cậy thấp/)
  assert.match(csv, /'=HYPERLINK\(""example""\)/)
  assert.equal(csv.split('\r\n').length, 2)
})

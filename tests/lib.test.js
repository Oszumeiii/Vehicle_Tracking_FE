import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { SESSION_KEY } from '../src/services/session.js'
import { ApiError, http, resolveUrl, tokenUrl } from '../src/lib/http.js'
import { editDistance, normalizePlate, plateMatch } from '../src/lib/plate.js'
import { errorMessage } from '../src/lib/errorMessages.js'
import { demoPositionFromStats, demoTarget, loopDistance } from '../src/lib/livePlayback.js'
import { pipelineSteps, traceEntry } from '../src/lib/pipelineText.js'
import { jobProgress, jobSteps, stageDetail } from '../src/lib/jobProgress.js'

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
  // No asset token yet: the bearer token is never put in the URL.
  assert.equal(tokenUrl('/media/m1/content'), '/api/v2/media/m1/content')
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

test('a demo camera plays where recognition is, wrapping around the looped file', () => {
  const at = '2026-11-02T10:00:00.000Z'
  const now = Date.parse(at) + 3000
  assert.equal(demoTarget({ position_seconds: 125.5, position_at: at, duration: 60 }, now), 8.5)
  assert.equal(demoTarget({ position_seconds: 10, position_at: at, duration: 60 }, Date.parse(at) - 5000), 10) // clock skew
  assert.equal(demoTarget({ position_seconds: null, position_at: at, duration: 60 }, now), null)
  assert.equal(demoTarget({ position_seconds: 5, position_at: at, duration: 0 }, now), null)
  assert.equal(loopDistance(0.5, 59.5, 60), 1)
  assert.equal(loopDistance(10, 14, 60), 4)
  assert.deepEqual(demoPositionFromStats({ position_seconds: 3, time: at, source_duration: 60 }), {
    position_seconds: 3, position_at: at, duration: 60,
  })
})

test('pipeline steps and trace lines explain each track in Vietnamese', () => {
  const session = {
    tracks_count: 7,
    stats: {
      stages: {
        decode: { read: 1000, dropped: 5, processed: 995 },
        sampling: { candidates: 500, kept: 300, skipped: 200, reasons: { motion: 250, live_track: 50, idle_skip: 200 } },
        detect: { batches: 40, frames: 300, boxes: 120, frames_without_plate: 200, ms_per_frame: 6.25 },
        tracking: { active: 2, finished: 7, rejected: { fewer_than_five_valid_frames: 3 } },
        ocr: { tracks: 7, readable: 2, low_confidence: 4, unreadable: 1, duplicates: 1, threshold: 0.96, ms_per_track: 12 },
      },
    },
  }
  const steps = pipelineSteps(session)
  assert.deepEqual(steps.map((s) => s.key), ['decode', 'sampling', 'detect', 'tracking', 'select', 'ocr', 'save'])
  assert.deepEqual(steps[0].metrics[2], ['Bị bỏ', '5 (0,5%)'])
  assert.deepEqual(steps[1].breakdown, [['Có chuyển động', 250], ['Đang bám một xe', 50]])
  assert.deepEqual(steps[4].breakdown, [['không đủ 5 ảnh biển dùng được', 3]])
  assert.deepEqual(steps[6].metrics[0], ['Đã lưu', '7'])
  assert.equal(steps[5].metrics.length, 4, 'sessions from before the OCR thread have no queue row')
  const ocr = { ...session.stats.stages.ocr, pending: 2, peak_pending: 3 }
  const queued = pipelineSteps({ ...session, stats: { stages: { ...session.stats.stages, ocr } } })
  assert.deepEqual(queued[5].metrics.at(-1), ['Đang chờ đọc', '2'])
  assert.equal(pipelineSteps({ stats: {} }), null)

  const base = { live_session_id: 's1', created_at: '2026-11-02T10:00:00.000Z' }
  const rejected = traceEntry({ ...base, payload: { stage: 'track_rejected', epoch: 0, track_id: '12', reason: 'fewer_than_five_valid_frames', observations: 3, seconds: 0.4 } })
  assert.equal(rejected.kind, 'rejected')
  assert.deepEqual(rejected.steps, ['Thấy biển 3 lần trong 0,4 s', 'Bị bỏ: không đủ 5 ảnh biển dùng được'])
  const read = traceEntry({ ...base, payload: { stage: 'track_ocr', track: 'e000-t000013', observations: 23, seconds: 2.1, frames: 5, text: '43A12345', confidence: 0.97, status: 'readable', threshold: 0.96, duplicate_of: null, ocr_ms: 12 } })
  assert.equal(read.id, 'o-s1-e000-t000013')
  assert.deepEqual(read.steps, ['Thấy biển 23 lần trong 2,1 s', 'Chọn 5 ảnh', 'OCR đọc «43A12345», tin cậy 0,97 ≥ 0,96', 'đọc rõ'])
  const low = traceEntry({ ...base, payload: { stage: 'track_ocr', track: 'e000-t000014', observations: 9, seconds: 1, frames: 5, text: 'ABC', confidence: 0.5, status: 'low_confidence', threshold: 0.96, duplicate_of: 'e000-t000013' } })
  assert.equal(low.steps[3], 'độ tin cậy thấp, trùng lượt trước')
  assert.ok(low.steps[2].endsWith('0,50 < 0,96'))
  assert.equal(traceEntry({ ...base, payload: { stage: 'other' } }), null)
})

test('upload jobs show their steps and the running stage counters', () => {
  const running = { status: 'running', stage: 'detection_tracking', pipeline_task: 'recognize' }
  assert.deepEqual(jobSteps(running).map((s) => [s.key, s.state]), [
    ['validating', 'done'], ['detection_tracking', 'current'], ['recognition', 'pending'], ['persisting', 'pending'],
  ])
  assert.deepEqual(jobSteps({ ...running, pipeline_task: 'prepare' }).map((s) => s.key), ['validating', 'detection_tracking', 'persisting'])
  assert.ok(jobSteps({ status: 'succeeded', stage: 'complete' }).every((s) => s.state === 'done'))
  assert.equal(jobSteps({ status: 'failed', stage: 'recognition' })[2].state, 'failed')
  assert.equal(jobProgress({ status: 'running', stage: 'recognition' }).label, 'Đang đọc biển số')

  assert.equal(stageDetail(running), null)
  const tracking = stageDetail({ ...running, progress: { step: 'tracking', decoded_frames: 1500, expected_frames: 3000, sampled_frames: 600, candidates: 4, active_tracks: 1, rejected: 2 } })
  assert.equal(tracking.percent, 50)
  assert.match(tracking.lines[0], /^Đã giải mã 1\.500 \/ 3\.000 khung hình/)
  assert.equal(stageDetail({ status: 'running', stage: 'recognition', progress: { done: 3, total: 4 } }).percent, 75)
  assert.equal(stageDetail({ status: 'running', stage: 'recognition', progress: { done: 0, total: 0 } }).percent, 100)
  assert.equal(stageDetail({ status: 'succeeded', stage: 'complete', progress: { done: 1, total: 1 } }), null)
})

test('similarity ranks exact above contained above one-off reads', async () => {
  const { plateSimilarity, cleanPlateInput } = await import('../src/lib/plate.js')
  assert.equal(plateSimilarity('ABC1D23', 'ABC-1D23'), 100)
  assert.ok(plateSimilarity('ABC1D2', 'ABC1D23') > plateSimilarity('ABC1D23', 'ABC1D24'))
  assert.equal(plateSimilarity('', 'ABC1D23'), 0)
  assert.equal(cleanPlateInput(' abc-1d.23 '), 'ABC1D23')
})

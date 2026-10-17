import { ApiError, request } from './client.js'

const POLL_MS = 2000
const PAGE = 200

export const stageLabels = {
  uploading: 'Đang tải video lên',
  queued: 'Đang chờ trong hàng đợi',
  running: 'Đang xử lý',
  validating: 'Kiểm tra đầu vào',
  detection_tracking: 'Phát hiện và theo dõi biển số',
  recognition: 'Nhận diện OCR',
  persisting: 'Lưu kết quả',
  matching: 'Đang lọc theo biển số',
  complete: 'Hoàn tất',
}

/** Same rule as the backend (uppercase, no spaces/hyphens), plus dots typed as "51A-123.45". */
export function normalizePlate(value) {
  return (value || '').replace(/[\s.-]+/gu, '').toUpperCase()
}

function editDistance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++)
      current.push(Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)))
    previous = current
  }
  return previous[b.length]
}

function formatTime(seconds) {
  if (seconds === null || seconds === undefined) return ''
  const minutes = Math.floor(seconds / 60)
  const rest = seconds - minutes * 60
  return `${String(minutes).padStart(2, '0')}:${rest.toFixed(2).padStart(5, '0')}`
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function pickPipeline() {
  const { items } = await request('/api/v2/pipelines')
  const candidates = items.filter((p) => p.task === 'recognize' && p.media_types.includes('video'))
  const ready = candidates.find((p) => p.ready)
  if (ready) return ready
  const reason = candidates[0]?.unavailable_reason || 'chưa cấu hình pipeline nhận diện video'
  throw new ApiError(503, `Pipeline nhận diện chưa sẵn sàng: ${reason}`)
}

async function waitForJob(jobId, onStage) {
  for (;;) {
    const job = await request(`/api/v2/recognition-jobs/${jobId}`)
    if (job.status === 'succeeded') return job
    if (job.status === 'failed')
      throw new ApiError(500, `Xử lý thất bại (${job.error_code || 'lỗi không rõ'}) ${job.error_message || ''}`.trim())
    onStage(job.status === 'queued' ? 'queued' : job.stage || 'running')
    await sleep(POLL_MS)
  }
}

async function allResults(jobId) {
  const results = []
  for (let offset = 0; ; offset += PAGE) {
    const page = await request(`/api/v2/recognition-jobs/${jobId}/results?limit=${PAGE}&offset=${offset}`)
    results.push(...page.items)
    if (results.length >= page.total || !page.items.length) return results
  }
}

/**
 * Upload a video, run the recognition pipeline and return the keyframes of every
 * track whose plate matches `licensePlate` exactly or within one character.
 * Frame `src` values are object URLs; the caller revokes them.
 */
export async function extractFrames(videoFile, licensePlate, onStage = () => {}) {
  const target = normalizePlate(licensePlate)
  const pipeline = await pickPipeline()

  onStage('uploading')
  const form = new FormData()
  form.append('file', videoFile)
  const media = await request('/api/v2/media', { method: 'POST', body: form })

  const job = await request('/api/v2/recognition-jobs', {
    method: 'POST',
    body: { media_id: media.id, pipeline_id: pipeline.id, input_mode: 'scene' },
  })
  onStage('queued')
  await waitForJob(job.job_id, onStage)

  onStage('matching')
  const results = await allResults(job.job_id)
  const matches = []
  for (const result of results) {
    const text = normalizePlate(result.effective_text || result.machine_text)
    if (!text) continue
    const distance = editDistance(text, target)
    if (distance <= 1) matches.push({ result, text, exact: distance === 0 })
  }
  matches.sort((a, b) => Number(b.exact) - Number(a.exact) || (a.result.start_seconds ?? 0) - (b.result.start_seconds ?? 0))

  const frames = []
  for (const { result, text, exact } of matches) {
    const detail = await request(`/api/v2/recognition-results/${result.id}`)
    for (const detection of detail.detections) {
      if (!detection.frame_url) continue
      // Evidence requires the Bearer token, so <img> cannot load the URL directly.
      const image = await request(detection.frame_url, { blob: true })
      frames.push({
        id: detection.id,
        src: URL.createObjectURL(image),
        timestamp: formatTime(detection.timestamp_seconds),
        confidence: detection.detection_score,
        bbox: detection.bbox,
        plate: text,
        exact,
        trackId: result.source_track_id,
      })
    }
  }
  const plates = [...new Set(results.map((r) => normalizePlate(r.effective_text || r.machine_text)).filter(Boolean))]
  return { frames, jobId: job.job_id, tracks: matches.length, plates }
}

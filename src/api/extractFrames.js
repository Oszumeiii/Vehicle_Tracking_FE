import { ApiError, request } from './client.js'

const POLL_MS = 2000
/** Source value meaning "search every processed video". */
export const ALL_VIDEOS = 'all'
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

export function editDistance(a, b) {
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


async function allPages(path) {
  const items = []
  const join = path.includes('?') ? '&' : '?'
  for (let offset = 0; ; offset += PAGE) {
    const page = await request(`${path}${join}limit=${PAGE}&offset=${offset}`)
    items.push(...page.items)
    if (items.length >= page.total || !page.items.length) return items
  }
}

const plateOf = (result) => normalizePlate(result.effective_text || result.machine_text)

/** Download the keyframes of matched tracks; `src` values are object URLs the caller revokes. */
async function framesFor(matches, videoNames = new Map()) {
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
        video: videoNames.get(result.media_id) || null,
      })
    }
  }
  return frames
}

/** Videos whose recognition already succeeded, newest first; the results are reused, not recomputed. */
export async function listProcessedVideos() {
  const [jobs, media] = await Promise.all([
    allPages('/api/v2/recognition-jobs?status=succeeded'),
    allPages('/api/v2/media'),
  ])
  const byId = new Map(media.map((m) => [m.id, m]))
  const latest = new Map()
  for (const job of jobs) {
    // Only OCR runs can be searched by plate; jobs are listed newest first.
    if (job.pipeline_task !== 'recognize' || latest.has(job.media_id)) continue
    const source = byId.get(job.media_id)
    if (!source) continue
    latest.set(job.media_id, {
      jobId: job.id,
      mediaId: job.media_id,
      name: source.original_name,
      sizeBytes: source.size_bytes,
      finishedAt: job.finished_at,
      tracks: job.statistics?.accepted_tracks ?? null,
    })
  }
  return [...latest.values()]
}

/** Search one processed video: exact or one-character-off plates, no reprocessing. */
export async function searchJob(jobId, licensePlate) {
  const target = normalizePlate(licensePlate)
  const results = await allPages(`/api/v2/recognition-jobs/${jobId}/results`)
  const matches = []
  for (const result of results) {
    const text = plateOf(result)
    if (!text) continue
    const distance = editDistance(text, target)
    if (distance <= 1) matches.push({ result, text, exact: distance === 0 })
  }
  matches.sort((a, b) => Number(b.exact) - Number(a.exact) || (a.result.start_seconds ?? 0) - (b.result.start_seconds ?? 0))
  const frames = await framesFor(matches)
  const plates = [...new Set(results.map(plateOf).filter(Boolean))]
  return { frames, jobId, tracks: matches.length, plates }
}

/** Search every processed video (latest run per video) via GET /recognition-results?plate=; exact match. */
export async function searchAllVideos(licensePlate, videos = []) {
  const target = normalizePlate(licensePlate)
  const results = await allPages(`/api/v2/recognition-results?plate=${encodeURIComponent(target)}`)
  const matches = results.map((result) => ({ result, text: plateOf(result), exact: true }))
  const names = new Map(videos.map((v) => [v.mediaId, v.name]))
  const frames = await framesFor(matches, names)
  return { frames, jobId: null, tracks: matches.length, plates: [], videos: new Set(results.map((r) => r.media_id)).size }
}

/** Upload a video and run the recognition pipeline; returns the finished job id. */
export async function processVideo(videoFile, onStage = () => {}) {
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
  return job.job_id
}

/** Upload, process, then search the new job for `licensePlate`. */
export async function extractFrames(videoFile, licensePlate, onStage = () => {}) {
  const jobId = await processVideo(videoFile, onStage)
  onStage('matching')
  return searchJob(jobId, licensePlate)
}

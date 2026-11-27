import { http, tokenUrl } from '../../../lib/http.js'
import { describe, MACHINE_STATUS, CONFIDENCE_STATUS, REVIEW_STATUS } from '../../../lib/labels.js'
import { formatDateTime, formatTimecode } from '../../../lib/format.js'

const METHODS = { joint_multiframe: 'Đọc ghép nhiều khung hình' }

/** One recognition result (or sighting) from /recognition-results, shaped for the Results screen. */
export function mapResult(item) {
  const start = Number(item.start_seconds || 0)
  const end = Number(item.end_seconds || start)
  const capturedAt = item.first_seen || item.captured_from || null
  const confidence = describe(CONFIDENCE_STATUS, item.confidence_status)
  return {
    id: item.id,
    rawId: item.id,
    origin: item.origin,
    matchDistance: item.match_distance ?? null,
    // match=fuzzy: same | alternative | confusable | near, and the alternative's probability.
    matchReason: item.match_reason ?? null,
    matchProbability: item.match_probability ?? null,
    // match=similar: the look-alike characters the read changes ([{ index, from, to, kinds }]).
    matchChanges: item.match_changes ?? null,
    revision: item.revision || 0,
    jobId: item.job_id,
    mediaId: item.media_id,
    streamSourceId: item.stream_source_id || null,
    startSeconds: start,
    endSeconds: end,
    videoTimeFormatted: formatTimecode(start),
    mediaDurationSeconds: item.media_duration_seconds ? Number(item.media_duration_seconds) : null,
    mediaType: item.media_type || 'video',
    // Empty when nothing was read; screens show "—" and the reading status instead of a made-up value.
    plate: item.effective_text || item.machine_text || '',
    machineText: item.machine_text || '',
    videoSource: item.media_original_name || (item.origin === 'live' ? 'Camera live' : 'Video đã tải lên'),
    capturedAt,
    uploadedAt: item.uploaded_at || null,
    timestampFormatted: capturedAt ? formatDateTime(capturedAt, { seconds: true }) : 'Chưa có thời gian ghi nhận',
    sightingCount: item.sighting_count ? Number(item.sighting_count) : null,
    lastSeen: item.last_seen || null,
    machineStatus: item.machine_status,
    machineStatusLabel: describe(MACHINE_STATUS, item.machine_status).label,
    confidence: item.confidence === null || item.confidence === undefined ? null : Number(item.confidence),
    confidenceStatus: item.confidence_status,
    confidenceLabel: confidence.label,
    confidenceTone: confidence.tone,
    recognitionMethod: METHODS[item.recognition_method] || item.recognition_method || null,
    reviewStatus: item.review_status,
    status: item.review_status === 'confirmed' || item.review_status === 'corrected' ? 'verified' : 'pending',
    statusLabel: describe(REVIEW_STATUS, item.review_status).label,
    trackId: item.source_track_id ?? null,
    croppedPlateImage: item.primary_detection_id ? tokenUrl(`/api/v2/detections/${item.primary_detection_id}/artifacts/crop`) : null,
    frameImage: item.primary_detection_id ? tokenUrl(`/api/v2/detections/${item.primary_detection_id}/artifacts/frame`) : null,
  }
}

/** Query of the review queue (GET /recognition-results). */
export const REVIEW_QUEUE = {
  origin: 'live',
  review_status: 'pending',
  confidence_status: 'low_confidence',
  min_crop_width: '50',
  order: 'confidence',
}

export const reportService = {
  async getCases(options = {}) {
    return (await reportService.getCasePage(options)).items
  },

  /**
   * match: 'contains' (default), 'exact', 'fuzzy' (look-alike misreads, nearest first) or
   * 'similar' (spellings with up to 2 look-alike characters, fewest changes first).
   * groupBy 'sighting' returns one row per vehicle sighting with sighting_count / first_seen / last_seen.
   */
  async getCasePage({ search = '', status = 'all', match = 'contains', origin = 'all', groupBy, queue = false, limit = 25, offset = 0, signal } = {}) {
    const cleanPlate = search.trim().replace(/[^A-Za-z0-9]/g, '').toUpperCase()
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
    if (cleanPlate) { params.set('plate', cleanPlate); params.set('match', match) }
    if (status !== 'all') params.set('review_status', status === 'verified' ? 'confirmed' : status)
    if (origin !== 'all') params.set('origin', origin)
    if (groupBy) params.set('group_by', groupBy)
    // Review queue: unreviewed low-confidence live reads with readable-size crops, most confident first.
    if (queue) for (const [key, value] of Object.entries(REVIEW_QUEUE)) params.set(key, value)
    const data = await http(`/recognition-results?${params}`, { signal })
    const items = (data.items || []).map(mapResult)
    return { items, total: Number(data.total ?? items.length), limit, offset }
  },

  async getCaseById(id) {
    return http(`/recognition-results/${id}`).catch(() => null)
  },

  async reviewCase(appearanceId, { action, correctedText, note, expectedRevision = 0 }) {
    return http(`/recognition-results/${appearanceId}/reviews`, {
      method: 'POST',
      body: { action, corrected_text: correctedText, note, expected_revision: expectedRevision },
    })
  },
}

export default reportService

import { http } from '../../../lib/http.js'
import { describe, MACHINE_STATUS, CONFIDENCE_STATUS, REVIEW_STATUS } from '../../../lib/labels.js'
import { API_BASE_URL, API_ORIGIN } from '../../../services/config.js'
import { getAuthToken, getAuthHeader } from '../../../services/apiClient.js'

export const reportService = {
  /**
   * Fetch all cases/history with optional search and filter
   * Connects to NestJS /api/v2/recognition-results
   */
  async getCases(options = {}) {
    return (await reportService.getCasePage(options)).items
  },

  async getCasePage({ search = '', status = 'all', limit = 25, offset = 0, signal } = {}) {
    const cleanPlate = search.trim().replace(/[^A-Za-z0-9]/g, '').toUpperCase()
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
    if (cleanPlate) { params.set('plate', cleanPlate); params.set('match', 'contains') }
    if (status !== 'all') params.set('review_status', status === 'verified' ? 'confirmed' : status)
    const data = await http(`/recognition-results?${params}`, { signal })
    const appearances = data.items || []
    const token = getAuthToken()
    const mapped = appearances.map((item, idx) => {
      const start = Number(item.start_seconds || 0)
      const end = Number(item.end_seconds || (start + 5))
      const duration = `${(end - start).toFixed(1)}s`
      const mins = Math.floor(start / 60).toString().padStart(2, '0')
      const secs = Math.floor(start % 60).toString().padStart(2, '0')
      const ms = Math.floor((start % 1) * 10)
      const videoTimeFormatted = `${mins}:${secs}.${ms}`
      const videoTimeRange = `[${start.toFixed(1)}s - ${end.toFixed(1)}s]`
      const plateText = item.effective_text || item.machine_text || cleanPlate || 'CHƯA RÕ'

      const cropUrl = item.primary_detection_id
        ? `${API_ORIGIN}/api/v2/detections/${item.primary_detection_id}/artifacts/crop?token=${token || ''}`
        : null

      const isVerified = item.review_status === 'confirmed' || item.review_status === 'corrected'
      const machineStatusLabel = describe(MACHINE_STATUS, item.machine_status).label
      const confidence = describe(CONFIDENCE_STATUS, item.confidence_status)
      const timestamp = item.captured_from || item.uploaded_at
      const methodLabel = item.recognition_method === 'joint_multiframe' ? 'Joint 5-Frame CTC' : (item.recognition_method || 'Joint 5-Frame')

      return {
        id: item.id ? `#SIGHT-${item.id.substring(0, 8)}` : `#TRK-${idx + 1}`,
        rawId: item.id,
        revision: item.revision || 0,
        jobId: item.job_id,
        mediaId: item.media_id,
        startSeconds: start,
        endSeconds: end,
        videoTimeFormatted,
        videoTimeRange,
        mediaDurationSeconds: item.media_duration_seconds ? Number(item.media_duration_seconds) : null,
        mediaType: item.media_type || 'video',
        plate: plateText,
        videoSource: item.media_original_name || (item.media_id ? `MEDIA_${item.media_id.substring(0, 8)}.mp4` : 'Video giám sát'),
        videoDuration: duration,
        queryTime: item.uploaded_at ? new Date(item.uploaded_at).toLocaleString('vi-VN') : 'Gần đây',
        timestampFormatted: timestamp ? new Date(timestamp).toLocaleString('vi-VN') : 'Chưa có thời gian ghi nhận',
        topKCount: '1 đoạn',
        machineStatus: item.machine_status,
        confidenceStatus: item.confidence_status,
        confidenceLabel: confidence.label,
        confidenceTone: confidence.tone,
        machineStatusLabel,
        recognitionMethod: methodLabel,
        reviewStatus: item.review_status,
        status: isVerified ? 'verified' : 'pending',
        statusLabel: describe(REVIEW_STATUS, item.review_status).label,
        vehicleType: 'Phương tiện giao thông',
        vehicleModel: 'Xe giám sát',
        keyframeImage: cropUrl,
        croppedPlateImage: cropUrl,
        frameInfo: `Track #${item.source_track_id || (idx + 1)}`,
        cameraNode: `Job: ${item.job_id ? item.job_id.substring(0, 8) : 'LOCAL'}`,
        investigator: 'Hệ thống AI (NestJS)',
        documentNumber: `BC-${item.id ? item.id.substring(0, 6) : (idx + 1)}/ALPR`,
      }
    })

    return { items: mapped, total: Number(data.total ?? mapped.length), limit, offset }
  },

  /**
   * Get appearance detail including detections and predictions
   */
  async getCaseById(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/recognition-results/${id}`, {
        headers: getAuthHeader(),
      })
      if (res.ok) return await res.json()
    } catch {}
    return null
  },

  /**
   * Submit manual review for appearance
   */
  async reviewCase(appearanceId, { action, correctedText, note, expectedRevision = 0 }) {
    const res = await fetch(`${API_BASE_URL}/recognition-results/${appearanceId}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify({
        action,
        corrected_text: correctedText,
        note,
        expected_revision: expectedRevision,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Thao tác kiểm duyệt thất bại.')
    }
    return await res.json()
  },
}

export default reportService

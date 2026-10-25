const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v2'
const API_ORIGIN = API_BASE_URL.replace(/\/api\/v[12]\/?$/, '')

function getAuthToken() {
  try {
    const raw = localStorage.getItem('vais_forensic_auth_session') || sessionStorage.getItem('vais_forensic_auth_session')
    if (raw) {
      const session = JSON.parse(raw)
      const token = session.token || session.access_token
      if (token && !token.startsWith('OFFLINE-AUTH-')) return token
    }
  } catch {}
  return null
}

function getAuthHeader() {
  const token = getAuthToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export const reportService = {
  /**
   * Fetch all cases/history with optional search and filter
   * Connects to NestJS /api/v2/recognition-results
   */
  async getCases({ search = '', status = 'all' } = {}) {
    const cleanPlate = (search || '').trim().replace(/[^A-Za-z0-9]/g, '').toUpperCase()

    try {
      const params = new URLSearchParams()
      if (cleanPlate) {
        params.append('plate', cleanPlate)
      }
      if (status && status !== 'all') {
        if (status === 'verified') params.append('review_status', 'confirmed')
        else if (status === 'pending') params.append('review_status', 'pending')
      }
      params.append('limit', '100')
      params.append('offset', '0')

      const url = `${API_BASE_URL}/recognition-results?${params.toString()}`
      const response = await fetch(url, {
        headers: getAuthHeader(),
      })

      if (response.ok) {
        const data = await response.json()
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
          const machineStatusMap = {
            readable: 'Đọc rõ',
            ambiguous: 'Nghi ngờ',
            unreadable: 'Không đọc được',
            not_run: 'Chưa OCR',
          }
          const machineStatusLabel = machineStatusMap[item.machine_status] || 'Chờ OCR'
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
            timestampFormatted: item.uploaded_at ? new Date(item.uploaded_at).toLocaleString('vi-VN') : new Date().toLocaleString('vi-VN'),
            topKCount: '1 đoạn',
            machineStatus: item.machine_status,
            machineStatusLabel,
            recognitionMethod: methodLabel,
            reviewStatus: item.review_status,
            status: isVerified ? 'verified' : 'pending',
            statusLabel: isVerified ? 'Đã xác nhận' : (item.review_status === 'pending' ? 'Chờ xác minh' : item.review_status),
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

        let result = mapped
        if (status && status !== 'all') {
          result = result.filter((item) => item.status === status)
        }
        if (cleanPlate) {
          result = result.filter((item) => {
            const plate = (item.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
            const rawId = (item.rawId || '').toUpperCase()
            const id = (item.id || '').toUpperCase()
            const source = (item.videoSource || '').toUpperCase()
            return plate.includes(cleanPlate) || rawId.includes(cleanPlate) || id.includes(cleanPlate) || source.includes(cleanPlate)
          })
        }
        return result
      }
    } catch {
      // Backend error
    }

    return []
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

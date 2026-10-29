import { MACHINE_STATUS, describe } from '../lib/labels'
import { readDisplaySettings } from '../lib/displaySettings'
import React, { useState, useRef, useEffect, useCallback } from 'react'
import { TacticalQueryBar } from '../features/tracking/components/TacticalQueryBar'
import { ForensicVideoStage } from '../features/tracking/components/ForensicVideoStage'
import { ForensicTimeline } from '../features/tracking/components/ForensicTimeline'
import { SegmentCardsList } from '../features/tracking/components/SegmentCardsList'
import { JobHistoryDrawer } from '../features/jobs/components/JobHistoryDrawer'
import { MediaLibraryModal } from '../features/media/components/MediaLibraryModal'
import { ReviewModal } from '../features/tracking/components/ReviewModal'
import { pipelineService } from '../features/pipelines/services/pipelineService'
import { mediaService } from '../features/media/services/mediaService'
import { jobService } from '../features/jobs/services/jobService'
import {
  API_BASE_URL,
  API_ORIGIN,
  getAuthToken,
  getAuthHeader,
  fetchAuthenticatedBlob,
} from '../services/apiClient'

// Levenshtein distance for fuzzy plate matching
function getLevenshteinDistance(a, b) {
  const matrix = []
  for (let i = 0; i <= b.length; i++) matrix[i] = [i]
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        )
      }
    }
  }
  return matrix[b.length][a.length]
}

function calculatePlateSimilarity(query, plate) {
  if (!query || !plate) return 0
  const q = query.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  const p = plate.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  if (!q || !p) return 0
  if (q === p) return 100
  if (p.includes(q) || q.includes(p)) {
    const minLen = Math.min(q.length, p.length)
    const maxLen = Math.max(q.length, p.length)
    return Math.round(80 + (20 * minLen) / maxLen)
  }
  const maxLen = Math.max(q.length, p.length)
  const dist = getLevenshteinDistance(q, p)
  return Math.max(0, Math.round((1 - dist / maxLen) * 100))
}

function formatTimecode(seconds) {
  if (isNaN(seconds) || seconds == null || seconds < 0) return '00:00:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  const ms = Math.floor((seconds % 1) * 10)
  const mm = m.toString().padStart(2, '0')
  const ss = s.toString().padStart(2, '0')
  return `00:${mm}:${ss}.${ms}`
}

/**
 * VAIS-Forensic ALPR - Live Video Tracking Workstation (NestJS API v2)
 */
export function LiveTrackingPage({ initialSession = null, onSessionConsumed = null }) {
  const [segments, setSegments] = useState([])
  const [activeSegment, setActiveSegment] = useState(null)
  const [targetPlate, setTargetPlate] = useState('')
  const [videoSource, setVideoSource] = useState('')
  const [currentJobId, setCurrentJobId] = useState(null)
  const [topKOption, setTopKOption] = useState(() => readDisplaySettings().topK)
  const [showGrid, setShowGrid] = useState(false)
  const [isScanning, setIsScanning] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [jobStatus, setJobStatus] = useState(null)

  const [autoplayNext] = useState(() => readDisplaySettings().autoplayNext)

  // Real Video Player State
  const videoRef = useRef(null)
  const pendingSeekTimeRef = useRef(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [currentTime, setCurrentTime] = useState(0)
  const [videoDuration, setVideoDuration] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState('1.0x')
  const [isMuted, setIsMuted] = useState(false)

  // Pipelines state
  const [pipelines, setPipelines] = useState([])
  const [selectedPipeline, setSelectedPipeline] = useState('pbl6-resnet34c-joint5-v1')

  // Modals & Drawers state
  const [jobHistoryOpen, setJobHistoryOpen] = useState(false)
  const [mediaLibraryOpen, setMediaLibraryOpen] = useState(false)
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [editingSegment, setEditingSegment] = useState(null)
  const [isSavingReview, setIsSavingReview] = useState(false)

  const hiddenUploadRef = useRef(null)
  const pollTimerRef = useRef(null)

  // Load and map results for a completed job
  const loadJobResults = useCallback(
    async (jobId, cameraLabel, stats = {}, targetAppearanceId = null, targetStartSeconds = null) => {
      try {
        let jobMediaId = null
        let jobDuration = 0
        let jobMediaName = cameraLabel

        // 1. Fetch Job Metadata to resolve media streaming URL
        try {
          const jobData = await jobService.getJobById(jobId)
          if (jobData?.media_id) {
            jobMediaId = jobData.media_id
            jobDuration = jobData.media_duration_seconds ? Number(jobData.media_duration_seconds) : 0
            if (jobData.media_original_name) jobMediaName = jobData.media_original_name
            const token = getAuthToken()
            const mediaUrl = `${API_BASE_URL}/media/${jobMediaId}/content${token ? `?token=${token}` : ''}`
            setVideoUrl(mediaUrl)
            setVideoSource(jobMediaName)
            if (jobDuration > 0) setVideoDuration(jobDuration)
          }
        } catch (e) {
          console.warn('Could not fetch job metadata:', e)
        }

        // 2. Fetch appearances for this job
        const resultsData = await jobService.getJobResults(jobId, { limit: 100 })
        const items = resultsData.items || []

        if (items.length === 0) {
          setSegments([])
          setActiveSegment(null)
          return
        }

        const cleanQuery = (targetPlate || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
        const totalVideoSeconds = jobDuration || 60

        const token = getAuthToken()
        const mapped = await Promise.all(
          items.map(async (p, idx) => {
            let cropBlobUrl = null
            let frameBlobUrl = null
            let formatValid = undefined
            let decoder = 'beam_filter'
            let detectionScore = null
            let primaryBbox = p.primary_bbox || null
            let primaryCropBbox = p.primary_crop_bbox || null

            if (p.primary_detection_id) {
              cropBlobUrl = `${API_ORIGIN}/api/v2/detections/${p.primary_detection_id}/artifacts/crop?token=${token || ''}`
              frameBlobUrl = `${API_ORIGIN}/api/v2/detections/${p.primary_detection_id}/artifacts/frame?token=${token || ''}`
            }

            if (!primaryBbox || !cropBlobUrl) {
              try {
                const detailRes = await fetch(`${API_BASE_URL}/recognition-results/${p.id}`, {
                  headers: getAuthHeader(),
                })
                if (detailRes.ok) {
                  const detail = await detailRes.json()
                  if (detail.detections && detail.detections.length > 0) {
                    const relCrop = detail.detections[0].crop_url
                    const relFrame = detail.detections[0].frame_url
                    detectionScore = detail.detections[0].detection_score ?? null
                    if (!cropBlobUrl) cropBlobUrl = relCrop ? `${API_ORIGIN}${relCrop}?token=${token || ''}` : null
                    if (!frameBlobUrl) frameBlobUrl = relFrame ? `${API_ORIGIN}${relFrame}?token=${token || ''}` : null
                    if (!primaryBbox) primaryBbox = detail.detections[0].bbox || null
                    if (!primaryCropBbox) primaryCropBbox = detail.detections[0].crop_bbox || null
                  }
                  const jointPred = detail.predictions?.find((pred) => pred.variant === 'joint')
                  if (jointPred?.decoding) {
                    formatValid = jointPred.decoding.format_valid
                    decoder = jointPred.decoding.decoder || 'beam_filter'
                  }
                }
              } catch {}
            }

            const startSec = Number(p.start_seconds || 0)
            const endSec = Number(p.end_seconds || (startSec + 2.5))
            const hasRealPlate = Boolean(p.effective_text || p.machine_text)
            const plateText = p.effective_text || p.machine_text || ''
            const plateDisplay = hasRealPlate
              ? plateText
              : `Biển số #${p.source_track_id || idx + 1} (Chưa OCR)`

            let similarity = 0
            if (cleanQuery && hasRealPlate) {
              similarity = calculatePlateSimilarity(cleanQuery, plateText)
            }

            const machineStatusLabel = describe(MACHINE_STATUS, p.machine_status).label

            let badgeLabel = idx === 0 ? 'Tốt nhất' : 'Rõ nét'
            let tag = 'Chờ duyệt'
            if (p.review_status === 'confirmed') {
              tag = 'Đã duyệt'
              badgeLabel = 'Đã xác nhận'
            } else if (p.review_status === 'corrected') {
              tag = 'Đã sửa'
              badgeLabel = 'Đã hiệu chỉnh'
            } else if (p.review_status === 'unreadable') {
              tag = 'Không đọc được'
              badgeLabel = 'Báo mờ'
            } else if (p.review_status === 'rejected') {
              tag = 'Đã bác bỏ'
              badgeLabel = 'Bác bỏ'
            } else if (p.machine_status === 'readable') {
              tag = 'Máy đã đọc ký tự'
              badgeLabel = 'Tự động'
            } else if (p.machine_status === 'ambiguous') {
              tag = 'Máy nghi ngờ'
              badgeLabel = 'Cần soát'
            } else {
              tag = 'Chưa nhận diện OCR'
              badgeLabel = `Track #${p.source_track_id || idx + 1}`
            }

            if (cleanQuery && hasRealPlate) {
              if (similarity >= 90) {
                badgeLabel = `Khớp ${similarity}%`
                tag = similarity === 100 ? 'Trùng khớp truy vấn' : 'Gần khớp truy vấn'
              } else if (similarity >= 60) {
                badgeLabel = `Gần đúng ${similarity}%`
              }
            }

            const methodLabel =
              p.recognition_method === 'joint_multiframe'
                ? 'Joint 5-Frame CTC'
                : p.recognition_method === 'single_image'
                ? 'Ảnh đơn'
                : 'YOLO11l + BoT-SORT'

            const timelineLeft = totalVideoSeconds > 0 ? Math.max(0, Math.min(98, (startSec / totalVideoSeconds) * 100)) : 5
            const timelineWidth = totalVideoSeconds > 0 ? Math.max(2.5, Math.min(100 - timelineLeft, ((endSec - startSec) / totalVideoSeconds) * 100)) : 4.5

            return {
              id: idx + 1,
              rawId: p.id,
              revision: p.revision || 0,
              sourceTrackId: p.source_track_id || idx + 1,
              title: `Xe #${p.source_track_id || idx + 1}: ${plateDisplay}`,
              badgeLabel,
              startSeconds: startSec,
              endSeconds: endSec,
              timeRange: `[${startSec.toFixed(1)}s - ${endSec.toFixed(1)}s]`,
              timecode: formatTimecode(startSec),
              timelinePercent: timelineLeft,
              timelineWidth,
              timelineLeft,
              tag,
              isTop: false,
              hasRealPlate,
              similarity,
              machineStatus: p.machine_status,
              confidenceStatus: p.confidence_status,
              machineStatusLabel,
              reviewStatus: p.review_status,
              recognitionMethod: p.recognition_method,
              methodLabel,
              formatValid,
              decoder,
              detectionScore,
              duration: `${(endSec - startSec).toFixed(1)}s`,
              frame: `Track #${p.source_track_id || idx + 1}`,
              plate: plateDisplay,
              vehicleInfo: `Trích xuất từ Job ${jobId.substring(0, 8)}`,
              camera: jobMediaName,
              fullImage: frameBlobUrl || cropBlobUrl,
              plateImage: cropBlobUrl,
              bbox: primaryBbox,
              cropBbox: primaryCropBbox,
            }
          })
        )

        if (cleanQuery) {
          mapped.sort((a, b) => (b.similarity || 0) - (a.similarity || 0))
        }
        mapped.forEach((item, index) => {
          item.isTop = index === 0
          if (index === 0 && item.similarity >= 80) item.badgeLabel = 'Khớp nhất'
        })

        setSegments(mapped)

        // Select requested appearance or default to first segment
        let targetSegment = mapped[0]
        if (targetAppearanceId) {
          const matched = mapped.find(
            (s) => s.rawId === targetAppearanceId || (targetPlate && s.plate === targetPlate)
          )
          if (matched) targetSegment = matched
        }
        setActiveSegment(targetSegment)

        // Seek video directly to the moment the vehicle appears in the video
        const seekTime = targetStartSeconds != null ? Number(targetStartSeconds) : (targetSegment?.startSeconds || 0)
        pendingSeekTimeRef.current = seekTime
        setCurrentTime(seekTime)
        if (videoRef.current && videoRef.current.readyState >= 1) {
          videoRef.current.currentTime = seekTime
          videoRef.current.play().catch(() => {})
        }
      } catch (err) {
        console.error('Lỗi tải kết quả:', err)
      }
    },
    [targetPlate]
  )

  const hasInitializedRef = useRef(false)
  const lastSessionKeyRef = useRef(null)

  // Fetch available pipelines on mount
  useEffect(() => {
    pipelineService
      .getPipelines()
      .then((items) => {
        if (items && items.length > 0) {
          setPipelines(items)
          const recognizePipe = items.find((p) => p.ready && p.task === 'recognize')
          const anyReady = items.find((p) => p.ready)
          const chosen = recognizePipe || anyReady || items[0]
          if (chosen) setSelectedPipeline(chosen.id)
        }
      })
      .catch(() => {})
  }, [])

  // Auto-load latest job ONLY on initial mount when no session was provided
  useEffect(() => {
    if (hasInitializedRef.current) return
    if (initialSession?.jobId) {
      hasInitializedRef.current = true
      return
    }

    hasInitializedRef.current = true
    jobService
      .getJobs({ status: 'succeeded', limit: 1 })
      .then((data) => {
        if (data?.items?.length > 0) {
          const latestJob = data.items[0]
          setCurrentJobId(latestJob.id)
          const token = getAuthToken()
          if (latestJob.media_id) {
            setVideoUrl(`${API_BASE_URL}/media/${latestJob.media_id}/content${token ? `?token=${token}` : ''}`)
          }
          const label = latestJob.media_original_name || latestJob.original_name || `Job #${latestJob.id.substring(0, 8)}`
          setVideoSource(label)
          loadJobResults(latestJob.id, label, latestJob.statistics || {})
        }
      })
      .catch(() => {})
  }, [loadJobResults, initialSession?.jobId])

  // Handle incoming session requested from ReportsPage or VehiclesPage
  useEffect(() => {
    if (!initialSession?.jobId) return

    const sessionKey = `${initialSession.jobId}_${initialSession.appearanceId || ''}_${initialSession.startSeconds || 0}_${initialSession._sessionId || ''}`
    if (lastSessionKeyRef.current === sessionKey) return
    lastSessionKeyRef.current = sessionKey
    hasInitializedRef.current = true

    const { jobId, mediaId, appearanceId, startSeconds, videoSource: vSource, plate } = initialSession

    setCurrentJobId(jobId)
    if (plate) {
      setTargetPlate(plate)
    }

    const token = getAuthToken()
    if (mediaId) {
      const mediaUrl = `${API_BASE_URL}/media/${mediaId}/content${token ? `?token=${token}` : ''}`
      setVideoUrl(mediaUrl)
    }
    if (vSource) {
      setVideoSource(vSource)
    }

    const targetSec = startSeconds != null ? Number(startSeconds) : 0
    pendingSeekTimeRef.current = targetSec
    setCurrentTime(targetSec)

    if (videoRef.current && videoRef.current.readyState >= 1) {
      videoRef.current.currentTime = targetSec
      videoRef.current.play().catch(() => {})
    }

    loadJobResults(
      jobId,
      vSource || `Job #${jobId.substring(0, 8)}`,
      {},
      appearanceId,
      targetSec
    )
  }, [initialSession, loadJobResults])

  // Cleanup polling timer on unmount
  useEffect(() => {
    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current)
      }
    }
  }, [])

  // Video element playback event handlers
  const handleTimeUpdate = (e) => {
    setCurrentTime(e.target.currentTime)
    if (e.target.paused || !activeSegment || e.target.currentTime < activeSegment.endSeconds) return
    const index = displayedSegments.findIndex((segment) => segment.id === activeSegment.id)
    if (index < 0 || e.target.currentTime > activeSegment.endSeconds + 1) return
    const next = displayedSegments[index + 1]
    if (autoplayNext && next) handleSelectSegment(next)
    else e.target.pause()
  }

  const handleLoadedMetadata = (e) => {
    const dur = e.target.duration
    if (dur && !isNaN(dur) && dur > 0) {
      setVideoDuration(dur)
      setSegments((prev) =>
        prev.map((s) => {
          const left = Math.max(0, Math.min(98, (s.startSeconds / dur) * 100))
          const width = Math.max(2.5, Math.min(100 - left, ((s.endSeconds - s.startSeconds) / dur) * 100))
          return {
            ...s,
            timelineLeft: left,
            timelinePercent: left,
            timelineWidth: width,
          }
        })
      )
    }
    if (pendingSeekTimeRef.current != null && videoRef.current) {
      const target = pendingSeekTimeRef.current
      pendingSeekTimeRef.current = null
      videoRef.current.currentTime = target
      setCurrentTime(target)
      videoRef.current.play().catch(() => {})
    }
  }

  const handleCanPlay = () => {
    if (pendingSeekTimeRef.current != null && videoRef.current) {
      const target = pendingSeekTimeRef.current
      pendingSeekTimeRef.current = null
      videoRef.current.currentTime = target
      setCurrentTime(target)
      videoRef.current.play().catch(() => {})
    }
  }

  const handleSeek = (newTime) => {
    const clamped = Math.max(0, Math.min(videoDuration || 9999, newTime))
    if (videoRef.current) {
      videoRef.current.currentTime = clamped
    }
    setCurrentTime(clamped)
  }

  const handleTogglePlay = () => {
    if (!videoRef.current) return
    if (isPlaying) {
      videoRef.current.pause()
    } else {
      videoRef.current.play().catch(console.error)
    }
  }

  const handleChangeSpeed = (newSpeed) => {
    const rate = parseFloat(newSpeed) || 1.0
    if (videoRef.current) {
      videoRef.current.playbackRate = rate
    }
    setPlaybackSpeed(newSpeed)
  }

  const handleToggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted
    }
    setIsMuted((prev) => !prev)
  }

  // Poll Job Status every 2 seconds
  const startPollingJob = useCallback(
    (jobId, fileName) => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current)

      pollTimerRef.current = setInterval(async () => {
        try {
          const data = await jobService.getJobById(jobId)
          setJobStatus({ ...data, _receivedAt: Date.now(), _pollError: false })

          if (data.status === 'succeeded') {
            clearInterval(pollTimerRef.current)
            setIsProcessing(false)
            await loadJobResults(jobId, fileName, data.statistics || {})
          } else if (data.status === 'failed') {
            clearInterval(pollTimerRef.current)
            setIsProcessing(false)
            alert(`Phân tích video thất bại: ${data.error_message || 'Lỗi không xác định'}`)
          }
        } catch {
          setJobStatus((previous) => ({ ...previous, _pollError: true }))
        }
      }, 2000)
    },
    [loadJobResults]
  )

  // Handle Video Upload to NestJS Backend
  const handleVideoUpload = async (file) => {
    if (!file) return

    const localUrl = URL.createObjectURL(file)
    setVideoUrl(localUrl)
    setVideoSource(file.name)
    setIsUploading(true)
    setIsProcessing(true)
    setJobStatus({ status: 'queued' })
    setSegments([])
    setActiveSegment(null)
    setCurrentTime(0)

    try {
      // Step 1: Upload media
      const mediaData = await mediaService.uploadMedia(file)
      const mediaId = mediaData.id || mediaData.media_id

      // Step 2: Create recognition job
      const pipeToUse = selectedPipeline || 'pbl6-resnet34c-joint5-v1'
      const jobData = await jobService.createJob({
        media_id: mediaId,
        pipeline_id: pipeToUse,
        input_mode: 'scene',
      })

      setCurrentJobId(jobData.job_id)
      startPollingJob(jobData.job_id, file.name)
    } catch (err) {
      setIsProcessing(false)
      alert(err.message || 'Lỗi khi tải video và khởi tạo tác vụ phân tích.')
    } finally {
      setIsUploading(false)
    }
  }

  // Handle selecting an already uploaded media asset from library
  const handleSelectMediaFromLibrary = async (mediaItem) => {
    setVideoSource(mediaItem.original_name)
    const token = getAuthToken()
    setVideoUrl(`${API_BASE_URL}/media/${mediaItem.id}/content${token ? `?token=${token}` : ''}`)
    setIsProcessing(true)
    setJobStatus({ status: 'queued' })
    setSegments([])
    setActiveSegment(null)
    setCurrentTime(0)

    try {
      const pipeToUse = selectedPipeline || 'pbl6-resnet34c-joint5-v1'
      const jobData = await jobService.createJob({
        media_id: mediaItem.id,
        pipeline_id: pipeToUse,
        input_mode: 'scene',
      })

      setCurrentJobId(jobData.job_id)
      startPollingJob(jobData.job_id, mediaItem.original_name)
    } catch (err) {
      setIsProcessing(false)
      alert(err.message || 'Lỗi khi khởi tạo tác vụ từ tệp media.')
    }
  }

  // Handle selecting a past completed job from history drawer
  const handleSelectJobFromHistory = async (job) => {
    setJobHistoryOpen(false)
    setCurrentJobId(job.id)
    const token = getAuthToken()
    if (job.media_id) {
      setVideoUrl(`${API_BASE_URL}/media/${job.media_id}/content${token ? `?token=${token}` : ''}`)
    }
    const label = job.media_original_name || job.original_name || `Tác vụ #${job.id.substring(0, 8)}`
    setVideoSource(label)

    if (job.status === 'succeeded') {
      setIsProcessing(false)
      setJobStatus(job)
      await loadJobResults(job.id, label, job.statistics || {})
    } else if (job.status === 'running' || job.status === 'queued') {
      setIsProcessing(true)
      setJobStatus(job)
      startPollingJob(job.id, label)
    }
  }

  // Trigger file selection from CTA
  const handleTriggerUpload = () => {
    if (hiddenUploadRef.current) {
      hiddenUploadRef.current.click()
    }
  }

  // Search License Plate
  const handleStartTracking = async () => {
    const cleanPlate = (targetPlate || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase()

    if (!cleanPlate && !currentJobId) {
      alert('Vui lòng nhập biển số xe cần tìm kiếm hoặc chọn/tải lên video giám sát.')
      return
    }

    setIsScanning(true)

    try {
      if (cleanPlate) {
        const sightingsRes = await fetch(
          `${API_BASE_URL}/recognition-results?plate=${cleanPlate}&match=contains&origin=upload&limit=50`,
          { headers: getAuthHeader() }
        )

        if (sightingsRes.ok) {
          const sightingsData = await sightingsRes.json()
          if (sightingsData.items && sightingsData.items.length > 0) {
            const firstResult = sightingsData.items[0]

            // If the matched plate comes from a job with video, load that job & video
            if (firstResult.job_id && firstResult.job_id !== currentJobId) {
              setCurrentJobId(firstResult.job_id)
              const token = getAuthToken()
              if (firstResult.media_id) {
                setVideoUrl(`${API_BASE_URL}/media/${firstResult.media_id}/content${token ? `?token=${token}` : ''}`)
              }
              const label = firstResult.media_original_name || `Job #${firstResult.job_id.substring(0, 8)}`
              setVideoSource(label)
              await loadJobResults(firstResult.job_id, label, {}, firstResult.id, firstResult.start_seconds)
              setIsScanning(false)
              alert(
                `Tìm thấy xe mang biển số "${cleanPlate}" trong video "${label}"! Hệ thống đã định vị đến đúng lúc xe xuất hiện (${firstResult.start_seconds?.toFixed(1) || 0}s).`
              )
              return
            }

            const token = getAuthToken()
            const mapped = sightingsData.items.map((item, idx) => {
              const cropBlobUrl = item.primary_detection_id
                ? `${API_ORIGIN}/api/v2/detections/${item.primary_detection_id}/artifacts/crop?token=${token || ''}`
                : null
              const frameBlobUrl = item.primary_detection_id
                ? `${API_ORIGIN}/api/v2/detections/${item.primary_detection_id}/artifacts/frame?token=${token || ''}`
                : null

                const startSec = Number(item.start_seconds || 0)
                const endSec = Number(item.end_seconds || startSec + 3)
                const plateText = item.effective_text || item.machine_text || cleanPlate
                const sim = calculatePlateSimilarity(cleanPlate, plateText)

                return {
                  id: idx + 1,
                  rawId: item.id,
                  revision: item.revision || 0,
                  title: `Lần xuất hiện #${idx + 1} (${plateText})`,
                  badgeLabel: sim === 100 ? 'Khớp chính xác' : `Khớp ${sim}%`,
                  startSeconds: startSec,
                  endSeconds: endSec,
                  timeRange: `[${startSec.toFixed(1)}s - ${endSec.toFixed(1)}s]`,
                  timecode: formatTimecode(startSec),
                  timelinePercent: Math.min(95, Math.max(5, startSec * 3)),
                  timelineWidth: 4.5,
                  timelineLeft: Math.min(90, Math.max(5, startSec * 3)),
                  tag: item.review_status === 'confirmed' ? 'Đã duyệt' : (item.review_status === 'corrected' ? 'Đã sửa' : 'Đã nhận diện'),
                  isTop: false,
                  similarity: sim,
                  hasRealPlate: true,
                  machineStatus: item.machine_status,
                  confidenceStatus: item.confidence_status,
                  machineStatusLabel: describe(MACHINE_STATUS, item.machine_status).label,
                  reviewStatus: item.review_status,
                  methodLabel: item.recognition_method === 'joint_multiframe' ? 'Joint 5-Frame CTC' : 'ALPR',
                  duration: `${(endSec - startSec).toFixed(1)}s`,
                  frame: `Track #${item.source_track_id || idx + 1}`,
                  plate: plateText,
                  vehicleInfo: `Media ID: ${item.media_id ? item.media_id.substring(0, 8) : 'GỐC'}`,
                  camera: videoSource || 'Camera giám sát',
                  fullImage: frameBlobUrl || cropBlobUrl,
                  plateImage: cropBlobUrl,
                  bbox: item.primary_bbox || null,
                  cropBbox: item.primary_crop_bbox || null,
                }
              })

            mapped.sort((a, b) => (b.similarity || 0) - (a.similarity || 0))
            mapped.forEach((m, i) => {
              m.isTop = i === 0
            })

            setSegments(mapped)
            setActiveSegment(mapped[0])
            handleSeek(mapped[0]?.startSeconds || 0)
            setIsScanning(false)
            alert(
              `Tìm thấy ${sightingsData.items.length} xe có biển số khớp với "${cleanPlate}"! Xe giống nhất đã được xếp lên vị trí #1.`
            )
            return
          }
        }
      }

      // If current Job is already loaded, re-rank
      if (segments.length > 0 && cleanPlate) {
        const reRanked = segments.map((seg) => {
          const sim = seg.hasRealPlate ? calculatePlateSimilarity(cleanPlate, seg.plate) : 0
          return {
            ...seg,
            similarity: sim,
            badgeLabel:
              sim === 100 ? 'Khớp chính xác' : sim >= 60 ? `Khớp ${sim}%` : seg.badgeLabel,
          }
        })
        reRanked.sort((a, b) => (b.similarity || 0) - (a.similarity || 0))
        reRanked.forEach((s, idx) => {
          s.isTop = idx === 0 && s.similarity >= 50
        })

        setSegments(reRanked)
        setActiveSegment(reRanked[0])
        handleSeek(reRanked[0]?.startSeconds || 0)
        setIsScanning(false)
        return
      }
    } catch {}

    setIsScanning(false)
    alert(`Không tìm thấy kết quả nào khớp với biển số "${cleanPlate}".`)
  }

  // Open Review Modal
  const handleOpenEditPlate = (seg) => {
    setEditingSegment(seg)
    setReviewModalOpen(true)
  }

  // Submit Review to Backend (confirm, correct, unreadable, reject)
  const handleSaveReview = async ({ appearanceId, action, correctedText, note, expectedRevision }) => {
    setIsSavingReview(true)
    try {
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

      if (res.ok) {
        const reviewData = await res.json()
        const newRevision = reviewData.revision ?? (expectedRevision + 1)
        const updatedText =
          action === 'correct'
            ? correctedText
            : action === 'confirm'
            ? editingSegment.plate
            : action === 'unreadable'
            ? '[KHÔNG ĐỌC ĐƯỢC]'
            : '[ĐÃ LOẠI BỎ]'

        // Update local segment
        setSegments((prev) =>
          prev.map((s) => {
            if (s.rawId === appearanceId) {
              return {
                ...s,
                plate: updatedText,
                title: `Xe #${s.sourceTrackId || s.id}: ${updatedText}`,
                tag: action === 'confirm' ? 'Đã duyệt' : action === 'correct' ? 'Đã sửa' : 'Đã loại bỏ',
                badgeLabel: action === 'confirm' ? 'Xác nhận' : action === 'correct' ? 'Đã sửa' : 'Từ chối',
                revision: newRevision,
              }
            }
            return s
          })
        )

        if (activeSegment?.rawId === appearanceId) {
          setActiveSegment((prev) => ({
            ...prev,
            plate: updatedText,
            title: `Xe #${prev.sourceTrackId || prev.id}: ${updatedText}`,
            tag: action === 'confirm' ? 'Đã duyệt' : action === 'correct' ? 'Đã sửa' : 'Đã loại bỏ',
            badgeLabel: action === 'confirm' ? 'Xác nhận' : action === 'correct' ? 'Đã sửa' : 'Từ chối',
            revision: newRevision,
          }))
        }

        setReviewModalOpen(false)
        setEditingSegment(null)
      } else {
        const err = await res.json().catch(() => ({}))
        alert(err.detail || err.message || 'Lỗi khi lưu kết quả kiểm duyệt.')
      }
    } catch {
      alert('Lỗi kết nối máy chủ.')
    } finally {
      setIsSavingReview(false)
    }
  }

  // Handle selecting a segment: activates and immediately seeks video to the moment the vehicle appears
  const handleSelectSegment = (seg) => {
    setActiveSegment(seg)
    if (seg?.startSeconds !== undefined) {
      handleSeek(seg.startSeconds)
      if (videoRef.current) {
        videoRef.current.play().catch(() => {})
      }
    }
  }

  const displayedSegments = React.useMemo(() => {
    if (topKOption === 'all') return segments
    const limit = parseInt(topKOption, 10) || 5
    return segments.slice(0, limit)
  }, [segments, topKOption])

  return (
    <div className="bg-background text-on-surface tracking-page h-full flex flex-col font-body-md text-body-md overflow-hidden antialiased select-none">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={hiddenUploadRef}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleVideoUpload(file)
          if (hiddenUploadRef.current) hiddenUploadRef.current.value = ''
        }}
        accept="video/mp4,video/mkv,video/avi,video/quicktime,.mp4,.avi,.mkv"
        className="hidden"
      />

      {/* Sub-Header: Tactical Query Control Bar */}
      <div className="shrink-0">
        <TacticalQueryBar
          targetPlate={targetPlate}
          onTargetPlateChange={setTargetPlate}
          videoSource={videoSource}
          onVideoUpload={handleVideoUpload}
          topKOption={topKOption}
          onTopKChange={setTopKOption}
          onStartTracking={handleStartTracking}
          isScanning={isScanning}
          isUploading={isUploading}
          pipelines={pipelines}
          selectedPipeline={selectedPipeline}
          onPipelineChange={setSelectedPipeline}
          onOpenMediaLibrary={() => setMediaLibraryOpen(true)}
          onOpenJobHistory={() => setJobHistoryOpen(true)}
          runningJobsCount={jobStatus?.status === 'running' ? 1 : 0}
        />
      </div>

      {/* Main Workspace (Left 65% / Right 35%) */}
      <main className="tracking-workspace flex-1 flex flex-col lg:flex-row overflow-hidden w-full flex-1 min-h-0 bg-background">
        {/* Left Column (65%): Video Player & Multi-Track Timeline */}
        <section className="tracking-player lg:w-[65%] w-full flex flex-col border-r border-outline-variant bg-surface-container-lowest overflow-hidden">
          <ForensicVideoStage
            videoRef={videoRef}
            videoUrl={videoUrl}
            activeSegment={activeSegment}
            isProcessing={isProcessing}
            jobStatus={jobStatus}
            onUploadClick={handleTriggerUpload}
            showGrid={showGrid}
            currentTime={currentTime}
            duration={videoDuration}
            isPlaying={isPlaying}
            onTogglePlay={handleTogglePlay}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onCanPlay={handleCanPlay}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onCaptureFrame={(seg) => {
              if (seg?.fullImage) {
                const a = document.createElement('a')
                a.href = seg.fullImage
                a.download = `evidence-frame-${seg.plate || 'vehicle'}.jpg`
                a.click()
              } else {
                alert(`Đã lưu khung hình: ${seg?.frame || 'Frame'}`)
              }
            }}
          />

          <ForensicTimeline
            segments={displayedSegments}
            activeSegmentId={activeSegment?.id || 1}
            onSelectSegment={handleSelectSegment}
            showGrid={showGrid}
            onToggleGrid={() => setShowGrid((prev) => !prev)}
            currentTime={currentTime}
            duration={videoDuration}
            isPlaying={isPlaying}
            playbackSpeed={playbackSpeed}
            isMuted={isMuted}
            onSeek={handleSeek}
            onTogglePlay={handleTogglePlay}
            onChangeSpeed={handleChangeSpeed}
            onToggleMute={handleToggleMute}
          />
        </section>

        {/* Right Column (35%): Top K Segments List */}
        <SegmentCardsList
          segments={displayedSegments}
          totalExtracted={segments.length}
          activeSegmentId={activeSegment?.id || 1}
          onSelectSegment={handleSelectSegment}
          onDownloadClip={(seg) => {
            if (seg?.plateImage) {
              const a = document.createElement('a')
              a.href = seg.plateImage
              a.download = `crop-${seg.plate || 'plate'}.jpg`
              a.click()
            }
          }}
          onPinEvidence={(seg) =>
            alert(`Đã ghim phân đoạn #${seg.id} (${seg.plate}) vào danh sách theo dõi.`)
          }
          onEditPlate={handleOpenEditPlate}
        />
      </main>

      {/* Modals & Drawers */}
      <JobHistoryDrawer
        isOpen={jobHistoryOpen}
        onClose={() => setJobHistoryOpen(false)}
        onSelectJob={handleSelectJobFromHistory}
        currentJobId={currentJobId}
      />

      <MediaLibraryModal
        isOpen={mediaLibraryOpen}
        onClose={() => setMediaLibraryOpen(false)}
        onSelectMedia={handleSelectMediaFromLibrary}
      />

      <ReviewModal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        segment={editingSegment}
        onSaveReview={handleSaveReview}
        isSaving={isSavingReview}
      />
    </div>
  )
}

export default LiveTrackingPage

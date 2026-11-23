import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { pipelineService } from '../pipelines/services/pipelineService'
import { mediaService } from '../media/services/mediaService'
import { jobService } from '../jobs/services/jobService'
import { http, tokenUrl } from '../../lib/http'
import { describe, MACHINE_STATUS } from '../../lib/labels'
import { cleanPlateInput, plateSimilarity } from '../../lib/plate'
import { readDisplaySettings } from '../../lib/displaySettings'

const METHODS = { joint_multiframe: 'Đọc ghép nhiều khung hình', single_image: 'Đọc một ảnh' }
const hasNoPlate = (status) => status === 'rejected' || status === 'unreadable'

function scoreMatch(query, plate) {
  const similarity = query && plate ? plateSimilarity(query, plate) : 0
  return { similarity, match: similarity === 100 ? 'exact' : similarity >= 80 ? 'near' : null }
}

function parseBox(raw) {
  if (Array.isArray(raw) && raw.length >= 4) return raw.map(Number)
  if (typeof raw === 'string') {
    try { const value = JSON.parse(raw); if (Array.isArray(value) && value.length >= 4) return value.map(Number) } catch { /* not a box */ }
  }
  return null
}

/** One appearance from /recognition-jobs/:id/results or /recognition-results, for the search screen. */
export function toSegment(item, query) {
  const effective = item.effective_text === undefined ? item.machine_text : item.effective_text
  const plate = hasNoPlate(item.review_status) ? '' : effective || ''
  const startSeconds = Number(item.start_seconds || 0)
  return {
    id: item.id,
    rawId: item.id,
    revision: item.revision || 0,
    trackId: item.source_track_id ?? null,
    plate,
    startSeconds,
    endSeconds: Number(item.end_seconds || startSeconds + 2.5),
    ...scoreMatch(query, plate),
    machineStatus: item.machine_status,
    machineStatusLabel: describe(MACHINE_STATUS, item.machine_status).label,
    confidenceStatus: item.confidence_status,
    reviewStatus: item.review_status,
    method: METHODS[item.recognition_method] || null,
    cropImage: item.primary_detection_id ? tokenUrl(`/api/v2/detections/${item.primary_detection_id}/artifacts/crop`) : null,
    frameImage: item.primary_detection_id ? tokenUrl(`/api/v2/detections/${item.primary_detection_id}/artifacts/frame`) : null,
    bbox: parseBox(item.primary_bbox),
    detectionScore: null,
    formatValid: undefined,
    mediaId: item.media_id,
    jobId: item.job_id,
    mediaName: item.media_original_name,
  }
}

/** Fills crop/frame/box from the detail endpoint for a selected result listed without them. */
function withDetail(segment, detail) {
  const first = detail.detections?.[0]
  const joint = detail.predictions?.find((prediction) => prediction.variant === 'joint')
  return {
    ...segment,
    detailLoaded: true,
    cropImage: segment.cropImage || (first?.crop_url ? tokenUrl(first.crop_url) : null),
    frameImage: segment.frameImage || (first?.frame_url ? tokenUrl(first.frame_url) : null),
    bbox: segment.bbox || parseBox(first?.bbox),
    detectionScore: first?.detection_score ?? null,
    formatValid: joint?.decoding?.format_valid,
  }
}

const rank = (segments) => [...segments].sort((a, b) => b.similarity - a.similarity || a.startSeconds - b.startSeconds)

/**
 * State and actions of the video search screen: pick or upload a video, run recognition,
 * follow the job, list the plates found, play the video at each one and review them.
 */
export function useVideoSearch({ toast, initialSession, onSessionConsumed, onJobSelected }) {
  const [settings] = useState(readDisplaySettings)
  const videoRef = useRef(null)
  const pendingSeek = useRef(null)
  const pollTimer = useRef(null)
  const localUrl = useRef(null)
  const selection = useRef(0)

  const [segments, setSegments] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [targetPlate, setTargetPlate] = useState('')
  const [source, setSource] = useState({ name: '', url: '', mediaId: null })
  const [jobId, setJobId] = useState(null)
  const [job, setJob] = useState(null)
  const [phase, setPhase] = useState('idle') // idle | uploading | processing | ready | empty
  const [scanning, setScanning] = useState(false)
  const stopFollowing = useCallback(() => {
    selection.current += 1
    clearTimeout(pollTimer.current)
    setScanning(false)
  }, [])
  const [pipelines, setPipelines] = useState([])
  const [pipelineId, setPipelineId] = useState('')
  const [topK, setTopK] = useState(settings.topK)
  const [player, setPlayer] = useState({ time: 0, duration: 0, playing: false, rate: 1, muted: false })

  const shown = useMemo(() => (topK === 'all' ? segments : segments.slice(0, Number(topK) || 5)), [segments, topK])
  const active = segments.find((segment) => segment.id === activeId) || null
  const detailId = active && !active.detailLoaded && !(active.bbox && active.cropImage) ? active.rawId : null
  useEffect(() => {
    if (!detailId) return
    const controller = new AbortController()
    http(`/recognition-results/${detailId}`, { signal: controller.signal }).then((detail) => {
      if (detail && !controller.signal.aborted) {
        setSegments((list) => list.map((segment) => segment.rawId === detailId ? withDetail(segment, detail) : segment))
      }
    }).catch(() => {}) // An unavailable image must not block searching or playing the video.
    return () => controller.abort()
  }, [detailId])

  const setVideo = useCallback((name, url, mediaId = null) => {
    if (localUrl.current && localUrl.current !== url) { URL.revokeObjectURL(localUrl.current); localUrl.current = null }
    setSource({ name, url, mediaId })
  }, [])

  const seek = useCallback((seconds, play = false) => {
    const video = videoRef.current
    const target = Math.max(0, seconds)
    if (video && video.readyState >= 1) {
      video.currentTime = Math.min(target, video.duration || target)
      if (play) video.play().catch(() => {})
    } else pendingSeek.current = { at: target, play }
    setPlayer((value) => ({ ...value, time: target }))
  }, [])

  const select = useCallback((segment, play = true) => {
    if (!segment) return
    setActiveId(segment.id)
    seek(segment.startSeconds, play)
  }, [seek])

  /** Loads a finished job's results; focus picks the appearance (or time) to open at. */
  const loadJob = useCallback(async (id, { name, focusId, focusSeconds, plate } = {}) => {
    const request = selection.current
    const query = cleanPlateInput(plate ?? targetPlate)
    try {
      const meta = await jobService.getJobById(id).catch(() => null)
      if (request !== selection.current) return
      if (meta?.media_id) setVideo(meta.media_original_name || name || 'Video', tokenUrl(`/media/${meta.media_id}/content`), meta.media_id)
      if (meta) setJob(meta)
      const found = []
      let total
      do {
        const page = await jobService.getJobResults(id, { limit: 200, offset: found.length })
        if (request !== selection.current) return
        total = page.total
        if (!page.items.length && found.length < total) throw new Error('Không tải đủ kết quả của tác vụ. Vui lòng mở lại video.')
        found.push(...page.items.map((item) => toSegment(item, query)))
      } while (found.length < total)
      const ranked = query ? rank(found) : found
      setSegments(ranked)
      setPhase(ranked.length ? 'ready' : 'empty')
      const focusIndex = focusId ? ranked.findIndex((segment) => segment.rawId === focusId) : -1
      if (focusIndex >= 0) setTopK((count) => focusIndex >= Number(count) ? 'all' : count)
      const focus = ranked[focusIndex] || ranked[0]
      if (focus) {
        setActiveId(focus.id)
        seek(focusSeconds ?? focus.startSeconds, true)
      } else setActiveId(null)
      return true
    } catch (error) {
      if (request !== selection.current) return
      setPhase('idle')
      toast.error(error.message || 'Không tải được kết quả của tác vụ.')
    }
  }, [seek, setVideo, targetPlate, toast])

  const follow = useCallback((id, name) => {
    const request = selection.current
    clearTimeout(pollTimer.current)
    setPhase('processing')
    // One request at a time, every 2 s.
    const poll = async () => {
      try {
        const data = await jobService.getJobById(id)
        if (request !== selection.current) return
        setJob({ ...data, _receivedAt: Date.now(), _pollError: false })
        if (data.status === 'succeeded') { await loadJob(id, { name }); return }
        if (data.status === 'failed') {
          setPhase('failed')
          toast.error(`Phân tích thất bại: ${data.error_message || 'lỗi không xác định'}.`)
          return
        }
      } catch {
        if (request !== selection.current) return
        setJob((previous) => ({ ...previous, _pollError: true }))
      }
      if (request === selection.current) pollTimer.current = setTimeout(poll, 2000)
    }
    pollTimer.current = setTimeout(poll, 1000)
  }, [loadJob, toast])

  const startJob = useCallback(async (mediaId, name) => {
    const created = await jobService.createJob({ media_id: mediaId, pipeline_id: pipelineId, input_mode: 'scene' })
    setJobId(created.job_id)
    setJob({ id: created.job_id, status: 'queued', created_at: new Date().toISOString() })
    follow(created.job_id, name)
    onJobSelected?.(created.job_id)
  }, [follow, pipelineId, onJobSelected])

  const reset = useCallback(() => { setSegments([]); setActiveId(null); setPlayer((value) => ({ ...value, time: 0, duration: 0 })) }, [])

  const upload = useCallback(async (file) => {
    if (!file) return
    if (!/^video\//.test(file.type) && !/\.(mp4|mkv|avi|mov)$/i.test(file.name)) {
      toast.error('Chỉ nhận tệp video MP4, MKV, AVI hoặc MOV.')
      return
    }
    stopFollowing()
    setJobId(null)
    const url = URL.createObjectURL(file)
    setVideo(file.name, url)
    localUrl.current = url
    reset()
    setPhase('uploading')
    setJob({ status: 'queued' })
    try {
      const media = await mediaService.uploadMedia(file)
      // The same file was uploaded before: the server keeps one copy.
      if (media.duplicate) toast.info('Video này đã được tải lên trước đó; dùng lại bản đã có.')
      setSource((value) => ({ ...value, mediaId: media.id || media.media_id }))
      await startJob(media.id || media.media_id, file.name)
    } catch (error) {
      setPhase('idle')
      toast.error(error.message || 'Không tải được video lên hoặc không tạo được tác vụ.')
    }
  }, [reset, setVideo, startJob, stopFollowing, toast])

  const analyzeMedia = useCallback(async (item) => {
    stopFollowing()
    setJobId(null)
    setVideo(item.original_name, tokenUrl(`/media/${item.id}/content`), item.id)
    reset()
    setPhase('processing')
    setJob({ status: 'queued' })
    try { await startJob(item.id, item.original_name) } catch (error) {
      setPhase('idle')
      toast.error(error.message || 'Không tạo được tác vụ cho video này.')
    }
  }, [reset, setVideo, startJob, stopFollowing, toast])

  const openJob = useCallback(async (item, focus = {}) => {
    stopFollowing()
    const request = selection.current
    reset()
    setJobId(item.id)
    setJob(null)
    setVideo('', '', null)
    setPhase('processing')
    try {
      const meta = await jobService.getJobById(item.id)
      if (request !== selection.current) return
      const name = meta.media_original_name || 'Video'
      if (meta.media_id) setVideo(name, tokenUrl(`/media/${meta.media_id}/content`), meta.media_id)
      setJob(meta)
      onJobSelected?.(item.id)
      if (meta.status === 'running' || meta.status === 'queued') { follow(item.id, name); return }
      if (meta.status === 'failed') { setPhase('failed'); return }
      await loadJob(item.id, { name, ...focus })
    } catch (error) {
      if (request !== selection.current) return
      setPhase('idle')
      setJobId(null)
      toast.error(error.message || 'Không mở được tác vụ.')
    }
  }, [follow, loadJob, onJobSelected, reset, setVideo, stopFollowing, toast])

  /** Prefer an exact match in the open video, then try other uploads and local near matches. */
  const search = useCallback(async () => {
    const plate = cleanPlateInput(targetPlate)
    if (!plate) { toast.info('Nhập biển số cần tìm.'); return }
    const request = selection.current
    const ranked = rank(segments.map((segment) => ({ ...segment, ...scoreMatch(plate, segment.plate) })))
    if (ranked[0]?.match === 'exact') {
      setSegments(ranked)
      select(ranked[0])
      return
    }
    setScanning(true)
    try {
      const found = await http(`/recognition-results?plate=${plate}&match=contains&origin=upload&limit=50`).catch(() => null)
      if (request !== selection.current) return
      const first = found?.items?.[0]
      if (first?.job_id && first.job_id !== jobId) {
        stopFollowing()
        reset()
        setPhase('processing')
        setJobId(first.job_id)
        onJobSelected?.(first.job_id)
        const loaded = await loadJob(first.job_id, { name: first.media_original_name, focusId: first.id, focusSeconds: Number(first.start_seconds || 0), plate })
        if (loaded) toast.success(`Tìm thấy ${plate} trong "${first.media_original_name || 'video'}". Đã chuyển tới lúc xe xuất hiện.`)
        return
      }
      if (ranked.length) {
        setSegments(ranked)
        if (ranked[0]?.similarity >= 50) { select(ranked[0]); return }
      }
      toast.info(`Không thấy biển ${plate} trong các video đã phân tích.`)
    } finally {
      if (request === selection.current) setScanning(false)
    }
  }, [jobId, loadJob, onJobSelected, reset, segments, select, stopFollowing, targetPlate, toast])

  const applyReview = useCallback((segmentId, { action, text, revision }) => {
    const status = { confirm: 'confirmed', correct: 'corrected', unreadable: 'unreadable', reject: 'rejected' }[action]
    setSegments((list) => list.map((segment) => {
      if (segment.id !== segmentId) return segment
      let plate = segment.plate
      if (hasNoPlate(status)) plate = ''
      if (action === 'correct') plate = text
      return { ...segment, revision, reviewStatus: status, plate, ...scoreMatch(targetPlate, plate) }
    }))
  }, [targetPlate])

  // Pipelines: prefer a ready recognition pipeline.
  useEffect(() => {
    pipelineService.getPipelines().then((items) => {
      if (!items?.length) return
      setPipelines(items)
      const chosen = items.find((p) => p.ready && p.task === 'recognize') || items.find((p) => p.ready) || items[0]
      if (chosen) setPipelineId(chosen.id)
    }).catch(() => {})
  }, [])

  // Entry: a stored result / job / video passed from another page, else the latest finished job.
  const sessionKey = useRef(null)
  useEffect(() => {
    // Once something is open, clearing the route state must not reload the latest job over it.
    if (!initialSession && sessionKey.current) return
    const key = initialSession ? `${initialSession.jobId ? 'job' : 'media'}:${initialSession.jobId}|${initialSession.mediaId}|${initialSession._sessionId}` : 'latest'
    if (sessionKey.current === key) return
    sessionKey.current = key
    if (initialSession?.jobId) {
      // URL sync after selecting/creating a job must not start a second request or job.
      if (initialSession.jobId === jobId && !initialSession._sessionId) return
      if (initialSession.plate) setTargetPlate(initialSession.plate)
      openJob({ id: initialSession.jobId }, { focusId: initialSession.appearanceId, focusSeconds: initialSession.startSeconds, plate: initialSession.plate || '' })
    } else if (initialSession?.mediaId) {
      // Starting a job is not idempotent: drop the request from history so a reload does not repeat it.
      onSessionConsumed?.()
      analyzeMedia({ id: initialSession.mediaId, original_name: initialSession.videoSource || 'Video' })
    } else {
      const request = selection.current
      jobService.getJobs({ status: 'succeeded', limit: 1 }).then((data) => {
        if (request !== selection.current) return
        const latest = data?.items?.[0]
        if (latest) { setJobId(latest.id); openJob(latest) }
      }).catch(() => {})
    }
  }, [initialSession, jobId, analyzeMedia, openJob, onSessionConsumed])

  useEffect(() => () => {
    stopFollowing()
    // StrictMode replays mount effects: re-open read-only entries after cancelling
    // their requests, but never repeat the media entry that creates a new job.
    if (sessionKey.current === 'latest' || sessionKey.current?.startsWith('job:')) sessionKey.current = null
    if (localUrl.current) URL.revokeObjectURL(localUrl.current)
  }, [stopFollowing])

  // <video> events
  const videoEvents = {
    onLoadedMetadata: (event) => {
      const duration = event.currentTarget.duration
      setPlayer((value) => ({ ...value, duration: Number.isFinite(duration) ? duration : value.duration }))
      if (pendingSeek.current) {
        const { at, play } = pendingSeek.current
        pendingSeek.current = null
        event.currentTarget.currentTime = at
        if (play) event.currentTarget.play().catch(() => {})
      }
    },
    onTimeUpdate: (event) => {
      const video = event.currentTarget
      setPlayer((value) => ({ ...value, time: video.currentTime }))
      // At the end of the selected appearance: go on to the next one, or pause.
      if (video.paused || !active || video.currentTime < active.endSeconds || video.currentTime > active.endSeconds + 1) return
      const index = shown.findIndex((segment) => segment.id === active.id)
      const next = index >= 0 ? shown[index + 1] : null
      if (settings.autoplayNext && next) select(next)
      else video.pause()
    },
    onPlay: () => setPlayer((value) => ({ ...value, playing: true })),
    onPause: () => setPlayer((value) => ({ ...value, playing: false })),
    onRateChange: (event) => setPlayer((value) => ({ ...value, rate: event.currentTarget.playbackRate })),
    onVolumeChange: (event) => setPlayer((value) => ({ ...value, muted: event.currentTarget.muted })),
  }

  const controls = {
    toggle: () => { const video = videoRef.current; if (!video) return; if (video.paused) video.play().catch(() => {}); else video.pause() },
    skip: (delta) => seek((videoRef.current?.currentTime || 0) + delta),
    seek,
    setRate: (rate) => { if (videoRef.current) videoRef.current.playbackRate = rate },
    toggleMute: () => { if (videoRef.current) videoRef.current.muted = !videoRef.current.muted },
    next: () => {
      if (!shown.length) return
      const index = shown.findIndex((segment) => segment.id === activeId)
      select(shown[(index + 1) % shown.length])
    },
    fullscreen: () => videoRef.current?.closest('[data-player]')?.requestFullscreen?.().catch(() => {}),
  }

  return {
    videoRef, videoEvents, controls, player,
    segments, shown, active, select, topK, setTopK,
    targetPlate, setTargetPlate, search, scanning,
    source, jobId, job, phase, upload, analyzeMedia, openJob,
    pipelines, pipelineId, setPipelineId, applyReview,
  }
}

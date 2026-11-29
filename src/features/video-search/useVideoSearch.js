import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { pipelineService } from '../pipelines/services/pipelineService'
import { mediaService } from '../media/services/mediaService'
import { jobService } from '../jobs/services/jobService'
import { http, tokenUrl } from '../../lib/http'
import { describe, MACHINE_STATUS } from '../../lib/labels'
import { cleanPlateInput } from '../../lib/plate'
import { readDisplaySettings } from '../../lib/displaySettings'
import { firstChoice, foundMessage, isSearchable, loadAllPages, matchFor, nextToAutoplay, rankSegments, withLookalike } from '../../lib/videoSearch'
import { changesText, prepareSummary } from '../../lib/similar.js'
import { similarPlates } from '../../api/live.js'

const METHODS = { joint_multiframe: 'Đọc ghép nhiều khung hình', single_image: 'Đọc một ảnh' }

function parseBox(raw) {
  if (Array.isArray(raw) && raw.length >= 4) return raw.map(Number)
  if (typeof raw === 'string') {
    try { const value = JSON.parse(raw); if (Array.isArray(value) && value.length >= 4) return value.map(Number) } catch { /* not a box */ }
  }
  return null
}

/** One appearance from /recognition-jobs/:id/results or /recognition-results, for the search screen. */
export function toSegment(item, query) {
  const plate = item.effective_text || item.machine_text || ''
  const startSeconds = Number(item.start_seconds || 0)
  const searchable = isSearchable(item.review_status)
  return {
    id: item.id,
    rawId: item.id,
    revision: item.revision || 0,
    trackId: item.source_track_id ?? null,
    plate,
    searchable,
    startSeconds,
    endSeconds: Number(item.end_seconds || startSeconds + 2.5),
    ...matchFor(query, plate, searchable),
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

/** Crop/frame/box from the detail endpoint, for a result listed without them. */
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

/**
 * State and actions of the video search screen: pick or upload a video, run recognition,
 * follow the job, list the plates found, play the video at each one and review them.
 */
export function useVideoSearch({ toast, initialSession, onSessionConsumed }) {
  const [settings] = useState(readDisplaySettings)
  const videoRef = useRef(null)
  const pendingSeek = useRef(null)
  const pollTimer = useRef(null)
  const localUrl = useRef(null)
  // Bumped whenever another video or job takes over the screen; late answers for the old one are dropped.
  const generation = useRef(0)
  // The plate the list is ranked against ('' when not searching).
  const rankedQuery = useRef('')
  // The searched plate's other readings (lib/similar.js), to keep marking results after a review.
  const rankedSummary = useRef(null)
  // True while the user goes through the list; false when a search or a link opened one plate.
  const browsing = useRef(true)
  // The appearance whose end has been handled, so pressing play there does not pause it again.
  const ended = useRef(null)

  const [segments, setSegments] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [targetPlate, setTargetPlate] = useState('')
  const [source, setSource] = useState({ name: '', url: '', mediaId: null })
  const [jobId, setJobId] = useState(null)
  const [job, setJob] = useState(null)
  const [phase, setPhase] = useState('idle') // idle | uploading | processing | ready | empty
  // The generation whose job results are loading (null when none): a stale load clears only its own.
  const [loadingGen, setLoadingGen] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [pipelines, setPipelines] = useState([])
  const [pipelineId, setPipelineId] = useState('')
  const [topK, setTopK] = useState(settings.topK)
  const [player, setPlayer] = useState({ time: 0, duration: 0, playing: false, rate: 1, muted: false })

  const shown = useMemo(() => (topK === 'all' ? segments : segments.slice(0, Number(topK) || 5)), [segments, topK])
  const active = segments.find((segment) => segment.id === activeId) || null

  const takeOver = useCallback(() => {
    clearTimeout(pollTimer.current)
    generation.current += 1
    return generation.current
  }, [])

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

  const select = useCallback((segment, play = true, { browse = true } = {}) => {
    if (!segment) return
    browsing.current = browse
    ended.current = null
    setActiveId(segment.id)
    seek(segment.startSeconds, play)
  }, [seek])

  /** The list shows the first N: make sure the chosen appearance is among them. */
  const reveal = useCallback((index) => {
    setTopK((count) => (count !== 'all' && index >= (Number(count) || 5) ? 'all' : count))
  }, [])

  /**
   * Loads every result of a finished job (all pages). focusId opens that appearance on its own
   * (from a search or another page); without it the job is opened for browsing. Returns true when loaded.
   */
  const loadJob = useCallback(async (id, { gen = generation.current, name, focusId, focusSeconds, plate } = {}) => {
    const query = cleanPlateInput(plate ?? targetPlate)
    const current = () => gen === generation.current
    setLoadingGen(gen)
    try {
      const meta = await jobService.getJobById(id).catch(() => null)
      if (!current()) return false
      if (meta?.media_id) setVideo(meta.media_original_name || name || 'Video', tokenUrl(`/media/${meta.media_id}/content`), meta.media_id)
      if (meta) setJob(meta)
      const { items, total, complete } = await loadAllPages((page) => jobService.getJobResults(id, page))
      if (!current()) return false
      if (!complete) toast.error(`Chỉ tải được ${items.length}/${total} lượt xe của tác vụ này, nên tìm kiếm có thể bỏ sót. Hãy mở lại video.`)
      const found = items.map((item) => toSegment(item, query))
      const ranked = query ? rankSegments(found) : found
      rankedQuery.current = query
      rankedSummary.current = null
      setSegments(ranked)
      setPhase(ranked.length ? 'ready' : 'empty')
      const index = focusId ? ranked.findIndex((segment) => segment.rawId === focusId) : -1
      const focus = ranked[Math.max(index, 0)]
      browsing.current = !focusId
      ended.current = null
      if (focus) {
        reveal(Math.max(index, 0))
        setActiveId(focus.id)
        seek(index >= 0 && focusSeconds != null ? focusSeconds : focus.startSeconds, true)
      } else setActiveId(null)
      return true
    } catch (error) {
      if (!current()) return false
      setPhase('idle')
      toast.error(error.message || 'Không tải được kết quả của tác vụ.')
      return false
    } finally {
      setLoadingGen((value) => (value === gen ? null : value))
    }
  }, [reveal, seek, setVideo, targetPlate, toast])

  const follow = useCallback((id, name, gen) => {
    clearTimeout(pollTimer.current)
    setPhase('processing')
    // One request at a time, every 2 s.
    const poll = async () => {
      try {
        const data = await jobService.getJobById(id)
        if (gen !== generation.current) return
        setJob({ ...data, _receivedAt: Date.now(), _pollError: false })
        if (data.status === 'succeeded') { await loadJob(id, { gen, name }); return }
        if (data.status === 'failed') {
          setPhase('idle')
          toast.error(`Phân tích thất bại: ${data.error_message || 'lỗi không xác định'}.`)
          return
        }
      } catch {
        if (gen !== generation.current) return
        setJob((previous) => ({ ...previous, _pollError: true }))
      }
      pollTimer.current = setTimeout(poll, 2000)
    }
    pollTimer.current = setTimeout(poll, 1000)
  }, [loadJob, toast])

  const startJob = useCallback(async (mediaId, name, gen) => {
    const created = await jobService.createJob({ media_id: mediaId, pipeline_id: pipelineId, input_mode: 'scene' })
    if (gen !== generation.current) return
    setJobId(created.job_id)
    setJob({ status: 'queued', created_at: new Date().toISOString() })
    follow(created.job_id, name, gen)
  }, [follow, pipelineId])

  const reset = useCallback(() => { setSegments([]); setActiveId(null); setPlayer((value) => ({ ...value, time: 0, duration: 0 })) }, [])

  const upload = useCallback(async (file) => {
    if (!file) return
    if (!/^video\//.test(file.type) && !/\.(mp4|mkv|avi|mov)$/i.test(file.name)) {
      toast.error('Chỉ nhận tệp video MP4, MKV, AVI hoặc MOV.')
      return
    }
    const gen = takeOver()
    const url = URL.createObjectURL(file)
    setVideo(file.name, url)
    localUrl.current = url
    reset()
    setPhase('uploading')
    setJob({ status: 'queued' })
    try {
      const media = await mediaService.uploadMedia(file)
      if (gen !== generation.current) return
      // The same file was uploaded before: the server keeps one copy.
      if (media.duplicate) toast.info('Video này đã được tải lên trước đó; dùng lại bản đã có.')
      setSource((value) => ({ ...value, mediaId: media.id || media.media_id }))
      await startJob(media.id || media.media_id, file.name, gen)
    } catch (error) {
      if (gen !== generation.current) return
      setPhase('idle')
      toast.error(error.message || 'Không tải được video lên hoặc không tạo được tác vụ.')
    }
  }, [reset, setVideo, startJob, takeOver, toast])

  const analyzeMedia = useCallback(async (item) => {
    const gen = takeOver()
    setVideo(item.original_name, tokenUrl(`/media/${item.id}/content`), item.id)
    reset()
    setPhase('processing')
    setJob({ status: 'queued' })
    try { await startJob(item.id, item.original_name, gen) } catch (error) {
      if (gen !== generation.current) return
      setPhase('idle')
      toast.error(error.message || 'Không tạo được tác vụ cho video này.')
    }
  }, [reset, setVideo, startJob, takeOver, toast])

  const openJob = useCallback(async (item, focus = {}) => {
    const gen = takeOver()
    setJobId(item.id)
    const name = item.media_original_name || 'Video'
    if (item.media_id) setVideo(name, tokenUrl(`/media/${item.media_id}/content`), item.media_id)
    if (item.status === 'running' || item.status === 'queued') { reset(); setJob(item); follow(item.id, name, gen); return }
    await loadJob(item.id, { gen, name, ...focus })
  }, [follow, loadJob, reset, setVideo, takeOver])

  /**
   * Plate search. An exact match in the open video wins, then another reading of the plate in the
   * open video (a character the OCR models confuse most), an exact match in another analysed video,
   * a near match here, and a plate containing the query elsewhere. Approximate matches are looked
   * for in the open video only. The plate found plays on its own and a toast says how it matched.
   */
  const search = useCallback(async () => {
    const plate = cleanPlateInput(targetPlate)
    if (!plate) { toast.info('Nhập biển số cần tìm.'); return }
    setScanning(true)
    try {
      // The plate's other readings, looked for in the open video only (null when it failed).
      const summary = jobId && segments.length ? prepareSummary(await similarPlates(plate, { jobId }).catch(() => null)) : null
      const ranked = rankSegments(segments.map((segment) => withLookalike({ ...segment, ...matchFor(plate, segment.plate, segment.searchable), changes: undefined }, summary)))
      rankedQuery.current = plate
      rankedSummary.current = summary
      if (ranked.length) setSegments(ranked)
      // null when the search itself failed: then it is not reported as "not found".
      const uploads = (match) => http(`/recognition-results?plate=${encodeURIComponent(plate)}&match=${match}&origin=upload&limit=50`)
        .then((data) => data?.items || []).catch(() => null)
      const contains = ranked[0]?.match === 'exact' || ranked[0]?.match === 'lookalike' ? [] : await uploads('contains')
      const choice = firstChoice({ query: plate, ranked, jobId, uploads: contains })
      if (!choice) {
        if (contains === null) toast.error('Không tìm được trong các video khác. Vui lòng thử lại.')
        else toast.info(`Không thấy biển ${plate} trong các video đã phân tích, kể cả cách đọc gần giống trong video này.`)
        return
      }
      const notify = choice.kind === 'exact' ? toast.success : toast.info
      if (choice.segment) {
        const segment = choice.segment
        reveal(ranked.findIndex((item) => item.id === segment.id))
        select(segment, true, { browse: false })
        const count = choice.kind === 'exact' ? ranked.filter((item) => item.match === 'exact').length : 1
        notify(foundMessage({ query: plate, kind: choice.kind, plate: segment.plate, seconds: segment.startSeconds, count, changes: segment.changes ? changesText(segment.changes) : '' }))
        return
      }
      const { item } = choice
      const seconds = Number(item.start_seconds || 0)
      const gen = takeOver()
      setJobId(item.job_id)
      if (await loadJob(item.job_id, { gen, name: item.media_original_name, focusId: item.id, focusSeconds: seconds, plate })) {
        notify(foundMessage({ query: plate, kind: choice.kind, plate: item.effective_text, seconds, mediaName: item.media_original_name || 'video' }))
      }
    } finally {
      setScanning(false)
    }
  }, [jobId, loadJob, reveal, segments, select, takeOver, targetPlate, toast])

  const applyReview = useCallback((segmentId, { action, text, revision }) => {
    const status = { confirm: 'confirmed', correct: 'corrected', unreadable: 'unreadable', reject: 'rejected' }[action]
    setSegments((list) => list.map((segment) => {
      if (segment.id !== segmentId) return segment
      const plate = action === 'correct' ? text : segment.plate
      const searchable = isSearchable(status)
      return withLookalike({ ...segment, revision, reviewStatus: status, plate, searchable, ...matchFor(rankedQuery.current, plate, searchable), changes: undefined }, rankedSummary.current)
    }))
  }, [])

  // A result listed without a crop or box: fetch them for the one on screen only.
  const detailId = active && !active.detailLoaded && !(active.bbox && active.cropImage) ? active.rawId : null
  useEffect(() => {
    if (!detailId) return
    let cancelled = false
    http(`/recognition-results/${detailId}`)
      .then((detail) => detail || {})
      .catch(() => ({})) // A missing image must not block searching or playing the video.
      .then((detail) => {
        if (!cancelled) setSegments((list) => list.map((segment) => (segment.rawId === detailId ? withDetail(segment, detail) : segment)))
      })
    return () => { cancelled = true }
  }, [detailId])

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
    const key = initialSession ? `${initialSession.jobId}|${initialSession.mediaId}|${initialSession._sessionId}` : 'latest'
    if (sessionKey.current === key) return
    sessionKey.current = key
    if (initialSession?.jobId) {
      const gen = takeOver()
      if (initialSession.plate) setTargetPlate(initialSession.plate)
      setJobId(initialSession.jobId)
      if (initialSession.mediaId) setVideo(initialSession.videoSource || 'Video', tokenUrl(`/media/${initialSession.mediaId}/content`), initialSession.mediaId)
      loadJob(initialSession.jobId, { gen, name: initialSession.videoSource, focusId: initialSession.appearanceId, focusSeconds: initialSession.startSeconds, plate: initialSession.plate || '' })
    } else if (initialSession?.mediaId) {
      // Starting a job is not idempotent: drop the request from history so a reload does not repeat it.
      onSessionConsumed?.()
      analyzeMedia({ id: initialSession.mediaId, original_name: initialSession.videoSource || 'Video' })
    } else {
      const gen = generation.current
      jobService.getJobs({ status: 'succeeded', limit: 1 }).then((data) => {
        const latest = data?.items?.[0]
        // Something else was opened meanwhile: keep it.
        if (latest && gen === generation.current) { setJobId(latest.id); openJob(latest) }
      }).catch(() => {})
    }
  }, [initialSession, loadJob, analyzeMedia, openJob, setVideo, onSessionConsumed, takeOver])

  useEffect(() => () => {
    clearTimeout(pollTimer.current)
    if (localUrl.current) URL.revokeObjectURL(localUrl.current)
  }, [])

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
      // At the end of the selected appearance: go on to the next one, or pause (once).
      if (video.paused || !active || ended.current === active.id || video.currentTime < active.endSeconds || video.currentTime > active.endSeconds + 1) return
      ended.current = active.id
      const next = nextToAutoplay({ shown, activeId: active.id, browsing: browsing.current, autoplayNext: settings.autoplayNext, query: rankedQuery.current })
      if (next) select(next)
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
    targetPlate, setTargetPlate, search, scanning, loading: loadingGen !== null,
    source, jobId, job, phase, upload, analyzeMedia, openJob,
    pipelines, pipelineId, setPipelineId, applyReview,
  }
}

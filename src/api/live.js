import { ApiError, request } from './client.js'
import { tokenUrl } from '../lib/http.js'
import { CONFIDENCE_STATUS } from '../lib/labels.js'
import { cleanPlate, journeyPath } from '../lib/journey.js'
import { cameraPipeline, defaultLivePipeline, pipelineSettings } from '../lib/pipelines.js'

// YouTube Live cameras on Vehicle_Tracking_BE: cameras, sessions, watchlist and stored results.

export const ACTIVE = ['queued', 'starting', 'running', 'reconnecting', 'stopping']

export const sessionLabels = {
  queued: 'Đang chờ',
  starting: 'Đang khởi động',
  running: 'Đang chạy',
  reconnecting: 'Đang kết nối lại',
  stopping: 'Đang dừng',
  stopped: 'Đã dừng',
  ended: 'Hết live',
  failed: 'Lỗi',
  interrupted: 'Bị gián đoạn',
}

export const confidenceLabels = Object.fromEntries(Object.entries(CONFIDENCE_STATUS).map(([key, value]) => [key, value.label]))

export const listCameras = async () => (await request('/api/v2/stream-sources?limit=200')).items

// location: {latitude, longitude, name?, heading?} or null/undefined (not set).
const withLocation = (body, location) => (location ? { ...body, location } : body)

export const createCamera = (name, url, location) =>
  request('/api/v2/stream-sources', { method: 'POST', body: withLocation({ name, url }, location) })

/** Videos an administrator can replay as a demo camera; null for other users. */
export async function listDemoVideos() {
  try {
    return (await request('/api/v2/demo-videos')).items
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) return null
    throw error
  }
}

export const createDemoCamera = (name, path, location) =>
  request('/api/v2/stream-sources', { method: 'POST', body: withLocation({ name, source_type: 'file', path }, location) })

/** An IP camera; the API keeps the URL's password and returns it as ***. */
export const createRtspCamera = (name, url, location) =>
  request('/api/v2/stream-sources', { method: 'POST', body: withLocation({ name, source_type: 'rtsp', url }, location) })

/**
 * A camera that replays an uploaded video as if it were live (same pipeline as a stream).
 * loop=false plays it once: the session ends with the video.
 */
export const createMediaCamera = (name, mediaId, loop = false, location) =>
  request('/api/v2/stream-sources', { method: 'POST', body: withLocation({ name, source_type: 'media', media_id: mediaId, loop }, location) })

/** Play an uploaded video as a live camera: reuse its replay camera or create one, then start a session. */
export async function replayAsLive(video, { loop = false } = {}) {
  const cameras = await listCameras()
  let camera = cameras.find((c) => c.source_type === 'media' && c.media_id === video.id)
  if (!camera) camera = await createMediaCamera(`Phát lại: ${video.original_name}`, video.id, loop)
  if (!camera.active_session) await startSession(camera.id)
  return camera
}

/** Set (or with null clear) where a camera is. */
export const setCameraLocation = (id, location) => updateCamera(id, { location })

export const updateCamera = (id, changes) =>
  request(`/api/v2/stream-sources/${id}`, { method: 'PATCH', body: changes })

export const deleteCamera = (id) => request(`/api/v2/stream-sources/${id}`, { method: 'DELETE' })

/** Latest keyframe of a camera as an object URL (caller revokes), or null before any track. */
export async function cameraSnapshot(id) {
  try {
    // 204 (no frame yet) comes back as null.
    const frame = await request(`/api/v2/stream-sources/${id}/snapshot`, { blob: true })
    return frame ? URL.createObjectURL(frame) : null
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

/**
 * How to show a camera as video: {kind: 'hls', url, delay_seconds} (IP camera recording),
 * {kind: 'demo', url, duration, position_seconds, position_at}, {kind: 'youtube', embed_url}
 * or {kind: 'snapshot'} (no video yet).
 */
export const liveView = (id) => request(`/api/v2/stream-sources/${id}/live-view`)

/** Every pipeline the server offers (lib/pipelines.js picks the ones a live camera can run). */
export const listPipelines = async () => (await request('/api/v2/pipelines')).items

const NO_PIPELINE = 'Chưa có pipeline nhận diện video sẵn sàng cho camera live.'

/** Start a session with the camera's own pipeline when it is ready, else the default one. */
export async function startSession(camera, maxHeight = 1080) {
  const pipeline = cameraPipeline(camera, await listPipelines())
  if (!pipeline) throw new ApiError(503, NO_PIPELINE)
  return request(`/api/v2/stream-sources/${camera.id}/sessions`, {
    method: 'POST',
    body: { pipeline_id: pipeline.id, max_height: maxHeight },
  })
}

/** Choose the pipeline a camera runs from its next session (24/7 restarts included). */
export const setCameraPipeline = (camera, pipelineId) =>
  updateCamera(camera.id, { auto_settings: pipelineSettings(camera, pipelineId) })

export const stopSession = (id) => request(`/api/v2/live-sessions/${id}/stop`, { method: 'POST' })

export async function setAlwaysOn(camera, enabled) {
  let auto = {}
  if (enabled && !camera.auto_settings?.pipeline_id) {
    const pipeline = defaultLivePipeline(await listPipelines())
    if (!pipeline) throw new ApiError(503, NO_PIPELINE)
    auto = { auto_settings: pipelineSettings(camera, pipeline.id) }
  }
  return updateCamera(camera.id, { always_on: enabled, ...auto })
}

/** Own entries and the shared ones (each with can_edit), newest first. */
export const listWatchlist = async () => (await request('/api/v2/watchlist?limit=200')).items

/** body: { plate, note?, reason?, priority?, expires_at?, shared? } (lib/watchlist.newEntry). */
export const addWatch = (body) => request('/api/v2/watchlist', { method: 'POST', body })

export const updateWatch = (id, changes) => request(`/api/v2/watchlist/${id}`, { method: 'PATCH', body: changes })

export const removeWatch = (id) => request(`/api/v2/watchlist/${id}`, { method: 'DELETE' })

/** Stored live results of a camera, newest first; grouped by vehicle sighting when asked; `session` keeps one session's. */
export async function cameraResults(cameraId, { plate = '', sightings = false, limit = 30, session = '' } = {}) {
  const query = new URLSearchParams({ stream_source_id: cameraId, limit: String(limit) })
  if (plate) query.set('plate', plate)
  if (sightings) query.set('group_by', 'sighting')
  if (session) query.set('live_session_id', session)
  return request(`/api/v2/recognition-results?${query}`)
}

/** The camera's most recent session, running or finished; null before its first. */
export async function latestSession(cameraId) {
  const page = await request(`/api/v2/live-sessions?${new URLSearchParams({ stream_source_id: cameraId, limit: '1' })}`)
  return page.items[0] || null
}

/**
 * "Có thể đọc thành": the other ways `plate` could have been read (characters the OCR models
 * confuse most) and which were read in a scope: cameraId (one camera) or jobId (one recognition
 * of a video). resultId (a read of the plate) puts the model's own alternatives first and is not
 * logged as a search.
 */
export async function similarPlates(plate, { cameraId, jobId, resultId } = {}) {
  const query = new URLSearchParams()
  if (cameraId) query.set('stream_source_id', cameraId)
  if (jobId) query.set('job_id', jobId)
  if (resultId) query.set('result_id', resultId)
  const tail = query.toString()
  return request(`/api/v2/plates/${encodeURIComponent(cleanPlate(plate))}/similar${tail ? `?${tail}` : ''}`)
}

/** Sightings of one plate, newest first, on one camera or on every camera. */
export async function plateSightings(plate, { cameraId, limit = 12 } = {}) {
  const query = new URLSearchParams({ plate: cleanPlate(plate), match: 'exact', group_by: 'sighting', limit: String(limit) })
  if (cameraId) query.set('stream_source_id', cameraId)
  return request(`/api/v2/recognition-results?${query}`)
}

/** Where a plate went: one point per sighting across cameras, legs between them and a summary. */
export const plateJourney = (plate, options) => request(journeyPath(plate, options))

/** Uploaded videos, newest first, with when (recorded_at) and where (location) they were filmed. */
export const listVideos = async () => (await request('/api/v2/media?limit=200')).items.filter((m) => m.media_type === 'video')

/** Set when and where a video was filmed (each null clears it); dated videos join journeys. */
export const setVideoPlaceTime = (id, changes) => request(`/api/v2/media/${id}`, { method: 'PATCH', body: changes })

/** Detection evidence of one result: crops and the keyframe that is still stored. */
export const resultDetail = (resultId) => request(`/api/v2/recognition-results/${resultId}`)

/** Where a result's video is: clip, cut of the camera recording, uploaded video, or none. */
export const videoInfo = (resultId) => request(`/api/v2/recognition-results/${resultId}/video-info`)

/** A video URL usable in <video src>: it cannot send the Bearer header, so the token goes in the query. */
export const videoSrc = tokenUrl

export const recordingCoverage = async (cameraId) =>
  (await request(`/api/v2/stream-sources/${cameraId}/recording/coverage`)).items

export const recordingPath = (cameraId, from, to) =>
  `/api/v2/stream-sources/${cameraId}/recording?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`

/** An authenticated evidence file as an object URL; null if it was pruned or is missing. */
export async function evidenceUrl(path) {
  try {
    return URL.createObjectURL(await request(path, { blob: true }))
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

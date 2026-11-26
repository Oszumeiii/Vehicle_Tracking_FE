import { request } from './client.js'

// Blind labelling of live tracks for threshold calibration (Vehicle_Tracking_BE docs/EVALUATION.md).

export const listSets = async () => (await request('/api/v2/evaluation-sets')).items

/** minCropWidth (px, optional) keeps only tracks whose plates are large enough for a person to read. */
export const createSet = (name, cameraId, perBin, minCropWidth) =>
  request('/api/v2/evaluation-sets', {
    method: 'POST',
    body: { name, stream_source_id: cameraId, per_bin: perBin, ...(minCropWidth ? { min_crop_width: minCropWidth } : {}) },
  })

export const deleteSet = (id) => request(`/api/v2/evaluation-sets/${id}`, { method: 'DELETE' })

/** Next item this user has not labelled; `skipped` holds ids passed over in this sitting. */
export const nextItem = (setId, skipped = []) =>
  request(`/api/v2/evaluation-sets/${setId}/next${skipped.length ? `?exclude=${skipped.join(',')}` : ''}`)

export const getItem = (setId, itemId) => request(`/api/v2/evaluation-sets/${setId}/items/${itemId}`)

/** plateText null means a person cannot read the plate either. */
export const saveLabel = (setId, itemId, plateText) =>
  request(`/api/v2/evaluation-sets/${setId}/items/${itemId}/label`, {
    method: 'PUT',
    body: { plate_text: plateText },
  })

/**
 * Sets made of stretches of a replayed video: each window with where the system found cars
 * (times only), the caller's progress and the vehicles they recorded as missed.
 */
export const listWindows = (setId) => request(`/api/v2/evaluation-sets/${setId}/windows`)

/** A vehicle the system did not find; plateText null when the plate cannot be read. */
export const addMiss = (setId, windowIndex, videoSeconds, plateText) =>
  request(`/api/v2/evaluation-sets/${setId}/misses`, {
    method: 'POST',
    body: { window_index: windowIndex, video_seconds: videoSeconds, plate_text: plateText },
  })

export const deleteMiss = (setId, missId) =>
  request(`/api/v2/evaluation-sets/${setId}/misses/${missId}`, { method: 'DELETE' })

export const setReport = (setId, { target = 0.95, minLabels = 1 } = {}) =>
  request(`/api/v2/evaluation-sets/${setId}/report?target=${target}&min_labels=${minLabels}`)

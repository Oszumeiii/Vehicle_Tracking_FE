// Which recognition pipeline (detector + OCR model) a live camera runs. A camera's choice is
// its auto_settings.pipeline_id: the worker restarts a 24/7 camera with it, and "Bật phiên"
// starts with it too. Pipelines come from GET /api/v2/pipelines.

/** Run settings a camera keeps next to its pipeline (the API's auto_settings is strict). */
const RUN_SETTINGS = ['min_confidence', 'max_track_seconds', 'max_height']

/**
 * A pipeline a live camera can run: five-frame joint OCR. `live` comes from the API; an API
 * without it is matched the way it lists joint pipelines (video only, never images).
 */
export const isLivePipeline = (pipeline) =>
  pipeline.live ?? (pipeline.task === 'recognize' && pipeline.media_types.includes('video') && !pipeline.media_types.includes('image'))

/** The pipeline `id` names, also under a former id of a renamed profile; null if none. */
export const findPipeline = (pipelines, id) =>
  (id && pipelines.find((pipeline) => pipeline.id === id || pipeline.aliases?.includes(id))) || null

/** The first ready live pipeline: what a camera without a usable choice of its own runs. */
export const defaultLivePipeline = (pipelines) => pipelines.find((pipeline) => isLivePipeline(pipeline) && pipeline.ready) || null

/** The camera's own choice when it is a ready live pipeline, else the default (null if none). */
export function cameraPipeline(camera, pipelines) {
  const own = findPipeline(pipelines, camera?.auto_settings?.pipeline_id)
  return own && own.ready && isLivePipeline(own) ? own : defaultLivePipeline(pipelines)
}

/** auto_settings that switch a camera to `pipelineId`, keeping its other run settings. */
export function pipelineSettings(camera, pipelineId) {
  const current = camera?.auto_settings || {}
  const kept = RUN_SETTINGS.filter((key) => current[key] !== undefined).map((key) => [key, current[key]])
  return { ...Object.fromEntries(kept), pipeline_id: pipelineId }
}

/** Short name of a pipeline's OCR model for a badge ("SVTRv2", "SE-ResNet34-C"), else its name. */
export function modelLabel(pipeline) {
  const recognizer = pipeline?.models?.recognizer || ''
  if (/svtr/i.test(recognizer)) return 'SVTRv2'
  if (/resnet34/i.test(recognizer)) return 'SE-ResNet34-C'
  return pipeline?.name || pipeline?.id || ''
}

/** A model picker option: the OCR model, marked when it is an experiment, the default or not ready. */
export function pipelineOption(pipeline, pipelines) {
  const experimental = /^thử nghiệm/i.test(pipeline.name || '')
  const fallback = defaultLivePipeline(pipelines)
  return `${modelLabel(pipeline)}${experimental ? ' · thử nghiệm' : ''}${fallback?.id === pipeline.id ? ' (mặc định)' : ''}${pipeline.ready ? '' : ' (chưa sẵn sàng)'}`
}

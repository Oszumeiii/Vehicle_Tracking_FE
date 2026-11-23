import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cameraPipeline, defaultLivePipeline, findPipeline, isLivePipeline, modelLabel, pipelineOption, pipelineSettings } from '../src/lib/pipelines.js'

// Shaped like GET /api/v2/pipelines on the laptop: a preparation profile, SVTRv2 (renamed from
// the old resnet34c id), SE-ResNet34-C, and an image+video recognizer a live camera cannot run.
const PREPARE = { id: 'prepare', task: 'prepare', media_types: ['image', 'video'], live: false, aliases: [], ready: true, name: 'Chỉ phát hiện', models: { recognizer: null } }
const SVTR = { id: 'pbl6-svtrv2-regional-joint5-v1', task: 'recognize', media_types: ['video'], live: true, aliases: ['pbl6-resnet34c-joint5-v1'], ready: true, name: 'OCR SVTRv2', models: { recognizer: 'trnvnhun/svtrv2-base-regional-pool-warmup/x.pt' } }
const R34C = { id: 'pbl6-resnet34c-joint5-v2', task: 'recognize', media_types: ['video'], live: true, aliases: [], ready: true, name: 'OCR SE-ResNet34-C', models: { recognizer: 'trnvnhun/icpr-2026-model/icpr_checkpoints_resnet34c/single_model_best.pt' } }
const SINGLE = { id: 'single', task: 'recognize', media_types: ['image', 'video'], live: false, aliases: [], ready: true, name: 'Từng ảnh', models: { recognizer: 'other.pt' } }
const ALL = [PREPARE, SVTR, R34C, SINGLE]

test('live pipelines are the five-frame joint ones, also from an API without the live flag', () => {
  assert.deepEqual(ALL.filter(isLivePipeline), [SVTR, R34C])
  const older = ALL.map(({ live: _live, ...rest }) => rest)
  assert.deepEqual(older.filter(isLivePipeline).map((p) => p.id), [SVTR.id, R34C.id])
})

test('a former id finds the renamed pipeline, so an old camera setting is not shown as another model', () => {
  assert.equal(findPipeline(ALL, 'pbl6-resnet34c-joint5-v1'), SVTR)
  assert.equal(findPipeline(ALL, R34C.id), R34C)
  assert.equal(findPipeline(ALL, 'gone'), null)
  assert.equal(findPipeline(ALL, undefined), null)
})

test('a camera runs its own ready choice, otherwise the first ready live pipeline', () => {
  assert.equal(defaultLivePipeline(ALL), SVTR)
  assert.equal(cameraPipeline({ auto_settings: {} }, ALL), SVTR)
  assert.equal(cameraPipeline({ auto_settings: { pipeline_id: R34C.id } }, ALL), R34C)
  assert.equal(cameraPipeline({ auto_settings: { pipeline_id: 'pbl6-resnet34c-joint5-v1' } }, ALL), SVTR)
  assert.equal(cameraPipeline({ auto_settings: { pipeline_id: 'gone' } }, ALL), SVTR)
  assert.equal(cameraPipeline({ auto_settings: { pipeline_id: SINGLE.id } }, ALL), SVTR, 'not a live pipeline')
  const notReady = [PREPARE, SVTR, { ...R34C, ready: false }]
  assert.equal(cameraPipeline({ auto_settings: { pipeline_id: R34C.id } }, notReady), SVTR)
  assert.equal(defaultLivePipeline([{ ...SVTR, ready: false }, R34C]), R34C)
  assert.equal(cameraPipeline({}, [PREPARE]), null)
})

test('switching the pipeline keeps the camera run settings and drops anything else', () => {
  const camera = { auto_settings: { pipeline_id: SVTR.id, min_confidence: 0.9, max_track_seconds: 45, max_height: 720, stale: 1 } }
  assert.deepEqual(pipelineSettings(camera, R34C.id), { min_confidence: 0.9, max_track_seconds: 45, max_height: 720, pipeline_id: R34C.id })
  assert.deepEqual(pipelineSettings({ auto_settings: {} }, R34C.id), { pipeline_id: R34C.id })
  assert.deepEqual(pipelineSettings({ auto_settings: null }, R34C.id), { pipeline_id: R34C.id })
})

test('the badge names the OCR model, falling back to the pipeline name', () => {
  assert.equal(modelLabel(SVTR), 'SVTRv2')
  assert.equal(modelLabel(R34C), 'SE-ResNet34-C')
  assert.equal(modelLabel(SINGLE), 'Từng ảnh')
  assert.equal(modelLabel(null), '')
})

test('the model picker next to "Bật phiên" names the model, the default and an experiment', () => {
  const HFPS = { ...SVTR, id: 'pbl6-svtrv2-regional-joint5-hfps-v1', aliases: [], name: 'Thử nghiệm · SVTRv2 lấy mẫu 15/20/25 fps → OCR joint 5 frame (chỉ 1 camera)' }
  const list = [...ALL, HFPS]
  assert.equal(pipelineOption(SVTR, list), 'SVTRv2 (mặc định)')
  assert.equal(pipelineOption(R34C, list), 'SE-ResNet34-C')
  assert.equal(pipelineOption(HFPS, list), 'SVTRv2 · thử nghiệm')
  assert.equal(pipelineOption({ ...R34C, ready: false }, list), 'SE-ResNet34-C (chưa sẵn sàng)')
})

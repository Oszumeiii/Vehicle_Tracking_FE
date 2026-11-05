import { formatNumber } from './format.js'

const STAGES = {
  queued: ['Đang chờ xử lý', 'Tác vụ đã được tiếp nhận và đang chờ worker.'],
  validating: ['Đang kiểm tra video', 'Kiểm tra đầu vào trước khi phân tích.'],
  downloading: ['Đang tải video', 'Chuẩn bị video để phân tích.'],
  detection_tracking: ['Đang phát hiện và bám vết', 'Phát hiện biển số và theo dõi phương tiện qua các khung hình.'],
  tracking: ['Đang bám vết phương tiện', 'Gom các lần xuất hiện của cùng phương tiện.'],
  feature_fusion: ['Đang tổng hợp ảnh biển số', 'Kết hợp các khung hình để phục vụ nhận diện.'],
  recognition_ocr: ['Đang đọc biển số', 'Nhận diện ký tự từ các ảnh đã chọn.'],
  recognition: ['Đang đọc biển số', 'Mô hình OCR đọc ký tự từ 5 ảnh biển của mỗi xe.'],
  persisting: ['Đang lưu kết quả', 'Lưu biển số và bằng chứng để tra cứu.'],
  complete: ['Đã hoàn tất', 'Kết quả đã sẵn sàng.'],
  failed: ['Xử lý thất bại', 'Tác vụ chưa hoàn thành.'],
}

export function jobProgress(job) {
  const status = job?.status || 'queued'
  const stage = status === 'queued' ? 'queued' : status === 'failed' ? 'failed'
    : status === 'succeeded' ? 'complete' : job?.stage
  const [label, detail] = STAGES[stage] || ['Đang xử lý', 'Chờ cập nhật giai đoạn từ hệ thống.']
  return { label, detail: job?.error_message || detail, stage, status }
}

const count = (value) => formatNumber(Number(value ?? 0))

/** Steps an upload job goes through, each done, current or pending (preparation skips OCR). */
export function jobSteps(job) {
  const keys = ['validating', 'detection_tracking', ...(job?.pipeline_task === 'prepare' ? [] : ['recognition']), 'persisting']
  const status = job?.status || 'queued'
  const at = status === 'succeeded' ? keys.length : status === 'queued' ? -1 : keys.indexOf(job?.stage)
  return keys.map((key, index) => ({
    key,
    label: STAGES[key][0].replace(/^Đang /, '').replace(/^./, (c) => c.toUpperCase()),
    state: at > index || status === 'succeeded' ? 'done' : at === index ? (status === 'failed' ? 'failed' : 'current') : 'pending',
  }))
}

/**
 * Counters of the running stage from the job's `progress` (updated every ~2 s by the worker):
 * {percent (0-100, or null), lines: [text]}. null when the worker reported nothing yet.
 */
export function stageDetail(job) {
  const progress = job?.progress
  if (!progress || job?.status !== 'running') return null
  if (job.stage === 'detection_tracking' && progress.step === 'tracking') {
    const expected = Number(progress.expected_frames)
    return {
      percent: expected > 0 ? Math.min(100, Math.round((100 * progress.decoded_frames) / expected)) : null,
      lines: [
        `Đã giải mã ${count(progress.decoded_frames)}${expected > 0 ? ` / ${count(expected)}` : ''} khung hình; ${count(progress.sampled_frames)} khung đưa vào detector.`,
        `${count(progress.candidates)} xe đã chốt đủ ảnh, ${count(progress.active_tracks)} xe đang bám, ${count(progress.rejected)} xe bị bỏ vì thiếu ảnh tốt.`,
      ],
    }
  }
  if (job.stage === 'detection_tracking' && progress.step === 'exporting_crops')
    return { percent: null, lines: [`Đang cắt và lưu ảnh biển của ${count(progress.candidates)} xe.`] }
  if (job.stage === 'recognition' && Number(progress.total) >= 0) {
    const total = Number(progress.total)
    return {
      percent: total > 0 ? Math.round((100 * progress.done) / total) : 100,
      lines: [`Đã đọc ${count(progress.done)} / ${count(total)} xe.`],
    }
  }
  return null
}

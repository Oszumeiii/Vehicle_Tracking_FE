// Text for the live "pipeline" view: what each step of the worker does, its counters, and
// one line per track (dropped, or read by OCR) from the SSE `trace` events.

import { formatNumber } from './format.js'

const number = (value, digits = 0) => formatNumber(value, digits)
const percent = (part, whole) => (whole > 0 ? `${number((100 * part) / whole, 1)}%` : '—')
const ms = (value) => (value == null ? '—' : `${number(value, 1)} ms`)
const sum = (values) => Object.values(values || {}).reduce((total, value) => total + value, 0)

export const REJECT_REASONS = {
  fewer_than_five_valid_frames: 'không đủ 5 ảnh biển dùng được',
  fewer_than_four_valid_frames: 'không đủ 4 ảnh biển dùng được',
}

export const GATE_REASONS = {
  motion: 'Có chuyển động',
  live_track: 'Đang bám một xe',
  periodic_probe: 'Kiểm tra định kỳ',
  confirm_scene: 'Xác nhận cảnh trống',
  warmup: 'Khởi động',
  disabled: 'Không lọc',
}

export const STATUS_TEXT = {
  readable: 'đọc rõ',
  low_confidence: 'độ tin cậy thấp',
  unreadable: 'không đọc được',
}

/**
 * The seven steps of a live session with their counters, from `stats.stages` (null before the
 * live process reports them). `breakdown` lists [label, count] pairs drawn as bars.
 */
export function pipelineSteps(session) {
  const stages = session?.stats?.stages
  if (!stages) return null
  const { decode, sampling, detect, tracking, ocr } = stages
  const rejected = sum(tracking.rejected)
  return [
    {
      key: 'decode',
      title: 'Nhận luồng',
      what: 'ffmpeg giải mã luồng camera thành từng khung hình. Khung hình đến lúc máy còn bận thì bị bỏ, để nhận diện không trễ dần.',
      metrics: [
        ['Khung hình nhận', number(decode.read)],
        ['Đã xử lý', number(decode.processed)],
        ['Bị bỏ', `${number(decode.dropped)} (${percent(decode.dropped, decode.read)})`],
      ],
    },
    {
      key: 'sampling',
      title: 'Lọc khung hình',
      what: 'Chỉ một phần khung hình vào detector: lấy dày khi có xe hoặc chuyển động, thưa khi cảnh đứng yên.',
      metrics: [
        ['Ứng viên', number(sampling.candidates)],
        ['Vào detector', number(sampling.kept)],
        ['Bỏ qua (cảnh tĩnh)', number(sampling.skipped)],
      ],
      breakdown: Object.entries(sampling.reasons || {})
        .filter(([reason]) => reason !== 'idle_skip')
        .map(([reason, count]) => [GATE_REASONS[reason] || reason, count]),
    },
    {
      key: 'detect',
      title: 'Phát hiện biển (YOLO)',
      what: 'Detector tìm vị trí biển số trong khung hình, chạy theo lô trên GPU.',
      metrics: [
        ['Khung hình', number(detect.frames)],
        ['Biển tìm thấy', number(detect.boxes)],
        ['Không có biển', number(detect.frames_without_plate)],
        ['Thời gian / khung', ms(detect.ms_per_frame)],
      ],
    },
    {
      key: 'tracking',
      title: 'Bám vết (BoT-SORT)',
      what: 'Nối các lần thấy cùng một biển qua nhiều khung hình thành một track. Xe đi khỏi khung thì track được chốt.',
      metrics: [
        ['Đang bám', number(tracking.active)],
        ['Đã chốt', number(tracking.finished + rejected)],
      ],
    },
    {
      key: 'select',
      title: 'Chọn 5 ảnh biển',
      what: 'Mỗi track chọn 5 ảnh biển tốt nhất, bỏ ảnh bị che, bị cắt mép hay sai tỷ lệ. Track không đủ ảnh tốt bị bỏ.',
      metrics: [
        ['Đủ ảnh', number(tracking.finished)],
        ['Bị bỏ', number(rejected)],
      ],
      breakdown: Object.entries(tracking.rejected || {}).map(([reason, count]) => [REJECT_REASONS[reason] || reason, count]),
    },
    {
      key: 'ocr',
      title: 'OCR ghép 5 ảnh',
      what: `Mô hình đọc ký tự từ cả 5 ảnh cùng lúc, trên một luồng riêng nên không làm chậm việc đọc khung hình. Độ tin cậy từ ${number(ocr.threshold, 2)} trở lên thì đánh dấu đọc rõ.`,
      metrics: [
        ['Đọc rõ', number(ocr.readable)],
        ['Tin cậy thấp', number(ocr.low_confidence)],
        ['Không đọc được', number(ocr.unreadable)],
        ['Thời gian / track', ms(ocr.ms_per_track)],
        // Sessions started before the background OCR thread have no queue to report.
        ...(ocr.pending === undefined ? [] : [['Đang chờ đọc', number(ocr.pending)]]),
      ],
    },
    {
      key: 'save',
      title: 'Lưu & đối chiếu',
      what: 'Mỗi track thành một kết quả kèm bằng chứng, được nối với lượt xuất hiện trước nếu trùng, và đối chiếu với watchlist.',
      metrics: [
        ['Đã lưu', number(session.tracks_count)],
        ['Trùng lượt trước', number(ocr.duplicates)],
      ],
    },
  ]
}

const seconds = (value) => `${number(value, 1)} s`

/**
 * One log line from an SSE `trace` event: a track dropped by crop selection, or read by OCR.
 * null for stages this view does not know.
 */
export function traceEntry(event) {
  const trace = event?.payload
  if (!trace) return null
  const base = { at: event.created_at, sessionId: event.live_session_id }
  if (trace.stage === 'track_rejected')
    return {
      ...base,
      id: `r-${event.live_session_id}-${trace.epoch}-${trace.track_id}`,
      kind: 'rejected',
      track: `#${trace.track_id}`,
      steps: [
        `Thấy biển ${number(trace.observations)} lần trong ${seconds(trace.seconds)}`,
        `Bị bỏ: ${REJECT_REASONS[trace.reason] || trace.reason}`,
      ],
    }
  if (trace.stage === 'track_ocr') {
    const confidence = Number(trace.confidence)
    const known = trace.confidence != null && Number.isFinite(confidence)
    return {
      ...base,
      id: `o-${event.live_session_id}-${trace.track}`,
      kind: 'ocr',
      track: trace.track,
      text: trace.text,
      status: trace.status,
      steps: [
        `Thấy biển ${number(trace.observations)} lần trong ${seconds(trace.seconds)}`,
        `Chọn ${number(trace.frames)} ảnh`,
        `OCR đọc «${trace.text || '—'}»${known ? `, tin cậy ${number(confidence, 2)} ${confidence >= trace.threshold ? '≥' : '<'} ${number(trace.threshold, 2)}` : ''}`,
        `${STATUS_TEXT[trace.status] || trace.status}${trace.duplicate_of ? ', trùng lượt trước' : ''}`,
      ],
      ocrMs: trace.ocr_ms,
    }
  }
  return null
}

/** Vietnamese labels and badge tones for backend enum values, in one place. */

export const MACHINE_STATUS = {
  readable: { label: 'Đã đọc ký tự', tone: 'neutral' },
  low_confidence: { label: 'Tin cậy thấp', tone: 'warning' },
  ambiguous: { label: 'Nghi ngờ', tone: 'warning' },
  unreadable: { label: 'Không đọc được', tone: 'danger' },
  not_run: { label: 'Chưa OCR', tone: 'neutral' },
}

export const REVIEW_STATUS = {
  pending: { label: 'Chờ duyệt', tone: 'warning' },
  confirmed: { label: 'Đã xác nhận', tone: 'success' },
  corrected: { label: 'Đã sửa', tone: 'info' },
  unreadable: { label: 'Không đọc được', tone: 'danger' },
  rejected: { label: 'Loại bỏ', tone: 'neutral' },
}

export const JOB_STATUS = {
  queued: { label: 'Đang chờ', tone: 'neutral' },
  running: { label: 'Đang xử lý', tone: 'info' },
  succeeded: { label: 'Hoàn tất', tone: 'success' },
  failed: { label: 'Thất bại', tone: 'danger' },
}

export function describe(map, value) {
  return map[value] || { label: value || '—', tone: 'neutral' }
}

export const CONFIDENCE_STATUS = {
  readable: { label: 'Đạt ngưỡng tin cậy', tone: 'success' },
  low_confidence: { label: 'Tin cậy thấp', tone: 'warning' },
  unreadable: { label: 'Không đọc được', tone: 'danger' },
}

/** Why a live session ended with an error (live_sessions.error_code). */
export const SESSION_ERRORS = {
  WORKER_INTERRUPTED: 'Máy chủ xử lý dừng giữa phiên. Bật phiên mới để tiếp tục.',
  AUTO_RESTART_FAILED: 'Không tự bật lại được phiên sau khi luồng bị ngắt.',
  CHECKPOINT_MISSING: 'Thiếu tệp mô hình nhận diện trên máy chủ.',
  CLIP_FAILED: 'Không cắt được đoạn video bằng chứng.',
  CUDA_ERROR: 'GPU gặp lỗi khi nhận diện.',
  CUDA_UNAVAILABLE: 'Máy chủ không có GPU dùng được.',
  ENVIRONMENT_ERROR: 'Môi trường xử lý trên máy chủ chưa cài đủ.',
  LIVE_PROCESS_EXITED: 'Tiến trình nhận diện live dừng bất ngờ.',
  LIVE_STALLED: 'Luồng camera không gửi khung hình mới trong một thời gian.',
  PIPELINE_FAILED: 'Quy trình nhận diện gặp lỗi.',
  SOURCE_MISSING: 'Không còn tìm thấy nguồn video của camera.',
  STREAM_FAILED: 'Không mở được luồng camera. Kiểm tra liên kết hoặc buổi phát trực tiếp đã kết thúc.',
}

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

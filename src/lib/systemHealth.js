// Operator alerts from GET /system/health (administrators), in the user's words.
import { formatRelative } from './format.js'
import { deliveryError } from './notifications.js'

// What the server reports as the cause, for the cases an operator can act on.
const CAUSES = [
  [/Unknown pipeline/i, 'camera dùng một pipeline đã bị đổi tên hoặc xóa'],
  [/checkpoint is unavailable/i, 'thiếu file model (checkpoint)'],
  [/checksum differs/i, 'file model sai checksum'],
  [/interpreter is unavailable/i, 'không tìm thấy Python của phần nhận diện'],
  [/WORKER_INTERRUPTED/, 'worker dừng giữa phiên'],
  [/STREAM_FAILED/, 'luồng video nguồn bị lỗi'],
  [/DISK_LOW/, 'ổ đĩa gần đầy'],
  [/No recognition pipeline/i, 'chưa cấu hình pipeline nhận diện'],
]

function cause(detail) {
  if (!detail) return ''
  const known = CAUSES.find(([pattern]) => pattern.test(detail))
  return known ? known[1] : detail
}

/** { title, detail } of one issue; unknown codes fall back to what the server sent. */
export function issueText(issue, now = Date.now()) {
  const why = cause(issue.detail)
  const since = issue.since ? formatRelative(issue.since, now) : ''
  switch (issue.code) {
    case 'WORKER_DOWN':
      return { title: 'Worker nhận diện không chạy', detail: 'Camera và video tải lên sẽ không được xử lý cho tới khi worker chạy lại.' }
    case 'CAMERA_DOWN':
      return {
        title: `Camera 24/7 "${issue.subject}" không chạy`,
        detail: [since && `Dừng từ ${since}`, why && `Nguyên nhân: ${why}`].filter(Boolean).join('. ') || 'Camera chưa có phiên nào.',
      }
    case 'BACKUP_OVERDUE':
      return { title: 'Database chưa được sao lưu', detail: issue.since ? `Bản sao lưu gần nhất: ${since}.` : 'Chưa có bản sao lưu nào.' }
    case 'PIPELINE_UNAVAILABLE':
      return { title: issue.subject ? `Pipeline "${issue.subject}" không sẵn sàng` : 'Pipeline nhận diện không sẵn sàng', detail: why ? `Nguyên nhân: ${why}.` : '' }
    case 'JOBS_WAITING':
      return { title: 'Có video chờ xử lý quá lâu', detail: since ? `Video chờ lâu nhất được gửi ${since}.` : '' }
    case 'DISK_LOW':
      return { title: 'Ổ đĩa máy chủ gần đầy', detail: 'Camera live đã tạm dừng và hệ thống từ chối video tải lên.' }
    case 'RESTART_NEEDED':
      return issue.subject === 'worker'
        ? {
            title: 'Worker nhận diện đang chạy code cũ',
            detail: `${since ? `Worker khởi động ${since}, ` : ''}sau đó code nhận diện trên máy đã đổi. Chạy start-all.cmd -Restart để áp dụng.`,
          }
        : { title: 'API đang chạy code cũ', detail: 'Bản build mới trên máy chưa được dùng. Chạy start-all.cmd -Restart để áp dụng.' }
    case 'BUILD_NEEDED':
      return {
        title: 'Code backend đã đổi nhưng chưa build',
        detail: `Mã nguồn được sửa ${since || 'gần đây'} nhưng chưa được build. Chạy start-all.cmd -Restart để build và khởi động lại.`,
      }
    case 'ALERTS_FAILING': {
      // detail: "N alert message(s) not delivered: <error>"
      const [, count, error] = /^(\d+) alert message\(s\) not delivered(?::\s*(.*))?/.exec(issue.detail || '') || []
      const channel = (issue.subject || '').replace(/^telegram: /, 'Telegram ').replace(/^webhook: /, 'webhook ')
      return {
        title: `Không gửi được cảnh báo qua ${channel || 'kênh thông báo'}`,
        detail: [count && `${count} tin chưa tới nơi`, error && `nguyên nhân: ${deliveryError(error)}`].filter(Boolean).join(', ') +
          '. Kiểm tra kênh ở Quản lý → Cài đặt.',
      }
    }
    default:
      return { title: issue.code, detail: issue.detail || '' }
  }
}

/** Errors first; 'error' when any issue is one, else 'warning', or null without issues. */
export function alertSummary(issues = []) {
  const sorted = [...issues].sort((a, b) => (a.severity === 'error' ? 0 : 1) - (b.severity === 'error' ? 0 : 1))
  return { issues: sorted, tone: !sorted.length ? null : sorted[0].severity === 'error' ? 'error' : 'warning' }
}

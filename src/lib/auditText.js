// Vietnamese wording of audit log entries (GET /audit-logs).

export const AUDIT_ACTIONS = {
  'auth.login': 'Đăng nhập',
  'auth.login_failed': 'Đăng nhập thất bại',
  'auth.logout': 'Đăng xuất',
  'user.create': 'Tạo tài khoản',
  'user.update': 'Sửa tài khoản',
  'results.search': 'Tra cứu biển số',
  'result.view': 'Xem bằng chứng',
  'result.review': 'Duyệt kết quả',
  'journey.view': 'Xem hành trình',
  'job.export': 'Xuất CSV',
  'job.delete': 'Xóa tác vụ',
  'media.update': 'Khai thời điểm/vị trí video',
  'media.delete': 'Xóa video/ảnh',
  'camera.create': 'Thêm camera',
  'camera.update': 'Sửa camera',
  'camera.delete': 'Xóa camera',
  'session.start': 'Bật phiên',
  'session.stop': 'Dừng phiên',
  'session.delete': 'Xóa phiên',
  'watchlist.add': 'Thêm vào danh sách theo dõi',
  'watchlist.delete': 'Bỏ khỏi danh sách theo dõi',
}

/** Filter choices: every action, plus whole groups ("auth." matches every sign-in action). */
export const AUDIT_FILTERS = [
  ['', 'Tất cả hành động'],
  ['auth.', 'Đăng nhập / đăng xuất'],
  ['results.search', 'Tra cứu biển số'],
  ['journey.view', 'Xem hành trình'],
  ['result.', 'Xem / duyệt kết quả'],
  ['camera.', 'Camera'],
  ['session.', 'Phiên live'],
  ['watchlist.', 'Danh sách theo dõi'],
  ['user.', 'Tài khoản'],
  ['job.', 'Tác vụ (xuất / xóa)'],
  ['media.', 'Video tải lên (khai báo / xóa)'],
]

export const auditActionLabel = (action) => AUDIT_ACTIONS[action] || action

const REASONS = { invalid: 'sai email hoặc mật khẩu', inactive: 'tài khoản bị khóa', throttled: 'bị chặn tạm vì thử sai nhiều lần' }
const FIELDS = {
  name: 'tên',
  location: 'vị trí',
  exclude_zones: 'vùng loại trừ',
  always_on: 'chạy 24/7',
  auto_settings: 'model nhận diện / cấu hình tự bật',
  url: 'địa chỉ nguồn',
  keyframe_retention_hours: 'thời hạn giữ khung hình',
  track_retention_days: 'thời hạn giữ lượt theo dõi',
  display_name: 'tên hiển thị',
  role: 'quyền',
  is_active: 'trạng thái',
  password: 'mật khẩu',
  recorded_at: 'thời điểm quay',
}

/** A short Vietnamese summary of an entry's details. */
export function auditDetail(entry) {
  const d = entry?.details || {}
  const parts = []
  if (d.plate) parts.push(`biển ${d.plate}${d.match && d.match !== 'exact' ? ` (${d.match === 'fuzzy' ? 'gần đúng' : 'chứa'})` : ''}`)
  if (d.email && entry.action?.startsWith('auth.')) parts.push(d.email)
  if (d.reason) parts.push(REASONS[d.reason] || d.reason)
  if (d.name) parts.push(`"${d.name}"`)
  if (d.email && entry.action?.startsWith('user.')) parts.push(d.email)
  if (Array.isArray(d.changed) && d.changed.length) parts.push(`đổi ${d.changed.map((f) => FIELDS[f] || f).join(', ')}`)
  if (d.action) parts.push(`thao tác ${d.action}`)
  if (d.corrected_text) parts.push(`sửa thành ${d.corrected_text}`)
  if (typeof d.sightings === 'number') parts.push(`${d.sightings} điểm`)
  if (typeof d.results === 'number') parts.push(`${d.results} kết quả`)
  if (d.captured_from || d.captured_to) parts.push('có lọc thời gian')
  return parts.join(' · ')
}

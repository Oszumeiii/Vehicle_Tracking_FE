/**
 * Vietnamese text for the backend's English error details. The API keeps English messages
 * (its contract); unknown details are shown as they are.
 */
const DETAILS = {
  'Invalid email or password.': 'Email hoặc mật khẩu không đúng.',
  'Invalid or expired session.': 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  'Authentication required.': 'Vui lòng đăng nhập.',
  'Account changed; sign in again.': 'Tài khoản vừa được thay đổi; vui lòng đăng nhập lại.',
  'Administrator access required.': 'Chỉ quản trị viên được thực hiện thao tác này.',
  'Cannot disable or demote the last administrator.': 'Không thể khóa hoặc hạ quyền quản trị viên cuối cùng.',
  'Request body is too large.': 'Dữ liệu gửi lên quá lớn.',
  'Request body is not valid JSON.': 'Dữ liệu gửi lên không hợp lệ.',
  'Invalid request.': 'Yêu cầu không hợp lệ.',
  'A value in the request is invalid or too long.': 'Có giá trị không hợp lệ hoặc quá dài.',
  'Resource already exists.': 'Dữ liệu này đã tồn tại.',
  'Resource is still referenced.': 'Dữ liệu này vẫn đang được sử dụng ở nơi khác.',
  'Internal server error.': 'Máy chủ gặp lỗi. Vui lòng thử lại sau.',
  'Database is unavailable or not migrated.': 'Cơ sở dữ liệu chưa sẵn sàng.',
  'Start time exceeds end time.': 'Thời điểm bắt đầu phải trước thời điểm kết thúc.',
  'Plate query cannot be empty.': 'Vui lòng nhập biển số cần tìm.',
  'Not enough free disk space on the server; free some space before uploading.': 'Ổ đĩa máy chủ gần đầy; xóa bớt dữ liệu trước khi tải video lên.',
  'Plate must have 1-16 characters.': 'Biển số phải có từ 1 đến 16 ký tự.',
  'File is empty.': 'Tệp rỗng.',
  'file is required.': 'Vui lòng chọn tệp.',
  'Supported: JPG, PNG, MP4, AVI, MOV.': 'Chỉ hỗ trợ JPG, PNG, MP4, AVI, MOV.',
  'Media cannot be decoded or exceeds image limits.': 'Không đọc được tệp hoặc ảnh vượt quá giới hạn kích thước.',
  'Delete referencing jobs first.': 'Hãy xóa các tác vụ đang dùng tệp này trước.',
  'Only finished jobs can be deleted.': 'Chỉ xóa được tác vụ đã kết thúc.',
  'Results are available only for succeeded jobs.': 'Chỉ tác vụ thành công mới có kết quả.',
  'Result revision changed; reload before editing.': 'Kết quả vừa được người khác sửa; hãy tải lại trước khi sửa.',
  'Result revision changed.': 'Kết quả vừa được người khác sửa; hãy tải lại.',
  'No readable plate to confirm; provide a correction.': 'Không có biển đọc được để xác nhận; hãy nhập biển đúng.',
  'This camera already has an active session.': 'Camera này đang có phiên chạy.',
  'This session has already finished.': 'Phiên này đã kết thúc.',
  'Stop the session before deleting it.': 'Hãy dừng phiên trước khi xóa.',
  'This camera has sessions and their results; it cannot be deleted.': 'Camera còn phiên và kết quả nên chưa xóa được.',
  'Only administrators can add demo cameras.': 'Chỉ quản trị viên được thêm camera demo.',
  'This plate is already on your watchlist.': 'Biển số này đã có trong danh sách theo dõi.',
  'This result has no video any more.': 'Video của kết quả này không còn được lưu.',
  'This time is no longer recorded.': 'Khoảng thời gian này không còn bản ghi.',
  'The demo video is no longer available.': 'Video demo không còn trên máy chủ.',
  'Too many open event streams; retry later.': 'Đang mở quá nhiều luồng sự kiện; thử lại sau.',
  'No live tracks to sample yet.': 'Camera live chưa có lượt xe nào để lấy mẫu.',
}

/** Vietnamese text for a backend detail string, or the detail itself when it is not known. */
export function translateDetail(detail) {
  if (DETAILS[detail]) return DETAILS[detail]
  const wait = /^Too many failed sign-ins\. Try again in (\d+) min\.$/.exec(detail)
  if (wait) return `Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ${wait[1]} phút.`
  if (/ not found\.$/.test(detail)) return 'Không tìm thấy dữ liệu yêu cầu.'
  return detail
}

/** Message for a failed response: the translated detail, otherwise one per status code. */
export function errorMessage(status, payload) {
  const detail = payload?.detail ?? payload?.message
  if (typeof detail === 'string') return translateDetail(detail)
  if (Array.isArray(detail)) {
    // Validation errors: [{ path, message }]; the field names say what to fix.
    const fields = [...new Set(detail.map((item) => item?.path?.join?.('.')).filter(Boolean))]
    return fields.length ? `Dữ liệu không hợp lệ ở trường: ${fields.join(', ')}.` : 'Dữ liệu gửi lên không hợp lệ.'
  }
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.'
  if (status === 404) return 'Không tìm thấy dữ liệu yêu cầu.'
  if (status === 413) return 'Dữ liệu gửi lên quá lớn.'
  if (status === 429) return 'Thao tác quá nhiều lần. Vui lòng thử lại sau.'
  if (status >= 500) return 'Máy chủ gặp lỗi. Vui lòng thử lại sau.'
  return `Máy chủ trả về lỗi ${status}.`
}

// Notification channels and alert deliveries (BE: /api/v2/notification-channels), in the user's words.

export const DELIVERY_STATUS = {
  pending: { label: 'Đang chờ gửi', tone: 'warning' },
  sent: { label: 'Đã gửi', tone: 'success' },
  failed: { label: 'Không gửi được', tone: 'danger' },
}

export const MIN_PRIORITY_OPTIONS = [
  { value: 'low', label: 'Mọi mức' },
  { value: 'normal', label: 'Từ mức thường' },
  { value: 'high', label: 'Chỉ mức cao' },
]

function host(url) {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

/** "Telegram @tuan", "Webhook Trung tâm (hooks.example)". */
export function channelName(channel) {
  if (!channel) return ''
  if (channel.kind === 'telegram') return `Telegram ${channel.label || channel.target}`
  return channel.label ? `Webhook ${channel.label} (${host(channel.target)})` : `Webhook ${host(channel.target)}`
}

/** The channel of a delivery row: "Telegram @tuan", "Webhook Trung tâm", "Webhook". */
export function deliveryChannel(item) {
  const kind = item?.channel_kind === 'telegram' ? 'Telegram' : 'Webhook'
  return item?.channel_label ? `${kind} ${item.channel_label}` : kind
}

const ERRORS = [
  [/blocked by the user|bot was kicked/i, 'người nhận đã chặn hoặc xóa bot'],
  [/chat not found/i, 'không tìm thấy cuộc trò chuyện Telegram'],
  [/not configured/i, 'hệ thống chưa cấu hình bot Telegram'],
  [/Unauthorized|HTTP 401/i, 'token bot Telegram không đúng'],
  [/turned off/i, 'kênh đã tắt'],
  [/private or local|private address/i, 'địa chỉ webhook trỏ vào mạng nội bộ'],
  [/must use https/i, 'webhook phải dùng https'],
  [/HTTP 5\d\d/, 'máy nhận webhook đang lỗi'],
  [/HTTP 4\d\d/, 'máy nhận webhook từ chối yêu cầu'],
  [/unreachable|timed out/i, 'không kết nối được tới nơi nhận'],
]

/** A delivery or channel error in Vietnamese; unknown errors as the server wrote them. */
export function deliveryError(message) {
  if (!message) return ''
  const known = ERRORS.find(([pattern]) => pattern.test(message))
  return known ? known[1] : message
}

/** Every date, time, number and size shown in the UI goes through these helpers (vi-VN). */

const valid = (value) => value !== null && value !== undefined && value !== '' && !Number.isNaN(new Date(value).getTime())
const pad = (value) => String(value).padStart(2, '0')

/** 04/11/2026 14:05 — `seconds: true` adds :ss. */
export function formatDateTime(value, { seconds = false, timeZone } = {}) {
  if (!valid(value)) return '—'
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    ...(seconds ? { second: '2-digit' } : {}), hourCycle: 'h23',
  }).formatToParts(new Date(value))
  const get = (type) => parts.find((part) => part.type === type)?.value
  return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')}${seconds ? `:${get('second')}` : ''}`
}

/** 04/11/2026 */
export function formatDate(value, { timeZone } = {}) {
  if (!valid(value)) return '—'
  return formatDateTime(value, { timeZone }).split(' ')[0]
}

/** 14:05:09 */
export function formatClock(value, { timeZone } = {}) {
  if (!valid(value)) return '—'
  return formatDateTime(value, { seconds: true, timeZone }).split(' ')[1]
}

/** Position inside a video: 01:23.4, or 1:02:03.4 past an hour. */
export function formatTimecode(seconds, { tenths = true } = {}) {
  if (!Number.isFinite(Number(seconds))) return '—'
  const total = Math.max(0, Number(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = Math.floor(total % 60)
  const tail = tenths ? `.${Math.floor((total % 1) * 10)}` : ''
  return `${hours ? `${hours}:${pad(minutes)}` : pad(minutes)}:${pad(secs)}${tail}`
}

/** Length of time: 5,2 giây · 3 phút 05 giây · 1 giờ 02 phút. */
export function formatDuration(seconds) {
  if (!Number.isFinite(Number(seconds))) return '—'
  const total = Math.max(0, Number(seconds))
  if (total < 60) return `${formatNumber(total, total < 10 ? 1 : 0)} giây`
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  if (hours) return `${hours} giờ ${pad(minutes)} phút`
  const secs = Math.floor(total % 60)
  return secs ? `${minutes} phút ${pad(secs)} giây` : `${minutes} phút`
}

/** "vừa xong", "3 phút trước", "2 giờ trước", "hôm qua", then the date. */
export function formatRelative(value, now = Date.now()) {
  if (!valid(value)) return '—'
  const diff = Math.round((now - new Date(value).getTime()) / 1000)
  if (diff < 0) return formatDateTime(value)
  if (diff < 45) return 'vừa xong'
  if (diff < 3600) return `${Math.max(1, Math.round(diff / 60))} phút trước`
  if (diff < 86400) return `${Math.round(diff / 3600)} giờ trước`
  if (diff < 172800) return 'hôm qua'
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} ngày trước`
  return formatDate(value)
}

/** 1.234 · 0,96 */
export function formatNumber(value, digits = 0) {
  if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return '—'
  return Number(value).toLocaleString('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

/** 0.961 -> 96% */
export function formatPercent(ratio, digits = 0) {
  if (!Number.isFinite(Number(ratio))) return '—'
  return `${formatNumber(Number(ratio) * 100, digits)}%`
}

/** 12,4 MB */
export function formatBytes(bytes) {
  if (!Number.isFinite(Number(bytes)) || Number(bytes) < 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let size = Number(bytes)
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) { size /= 1024; unit++ }
  return `${formatNumber(size, unit === 0 || size >= 100 ? 0 : 1)} ${units[unit]}`
}

/** Keeps both ends of long names: "04_5phut_0…h35m.mp4". */
export function truncateMiddle(text, max = 32) {
  const value = String(text ?? '')
  if (value.length <= max) return value
  const keep = max - 1
  const head = Math.ceil(keep * 0.55)
  return `${value.slice(0, head)}…${value.slice(value.length - (keep - head))}`
}

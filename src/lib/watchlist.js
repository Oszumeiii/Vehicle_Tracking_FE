// Watchlist entries and their alerts (BE: /api/v2/watchlist, alert events), in the user's words.

export const WATCH_REASONS = {
  stolen: 'Xe mất cắp',
  wanted: 'Truy tìm',
  suspect: 'Nghi vấn',
  vip: 'Xe ưu tiên',
  other: 'Khác',
}

export const WATCH_PRIORITIES = { high: 'Cao', normal: 'Thường', low: 'Thấp' }

/** Badge tone of a priority. */
export const PRIORITY_TONE = { high: 'danger', normal: 'warning', low: 'neutral' }

const DAY = 86_400_000

function pad(value) {
  return String(value).padStart(2, '0')
}

/** "YYYY-MM-DD" of a date in local time, for <input type="date">. */
export function dateInput(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * expires_at for a date picked in the form: the end of that day, local time; null when
 * empty. Throws when the day has already ended.
 */
export function expiryFromDate(text, now = Date.now()) {
  if (!text) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  if (!match) throw new Error('Ngày hết hạn không hợp lệ.')
  const end = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 23, 59, 59)
  if (end.getTime() <= now) throw new Error('Ngày hết hạn phải từ hôm nay trở đi.')
  return end.toISOString()
}

/** "Không hết hạn", "Đã hết hạn", "Hết hạn hôm nay", "Còn 3 ngày". */
export function expiryText(entry, now = Date.now()) {
  if (!entry?.expires_at) return 'Không hết hạn'
  const left = new Date(entry.expires_at).getTime() - now
  if (entry.expired || left <= 0) return 'Đã hết hạn'
  if (left < DAY) return 'Hết hạn hôm nay'
  return `Còn ${Math.ceil(left / DAY)} ngày`
}

/** Request body of a new entry, from the form (plate already cleaned). */
export function newEntry(form, { canShare = false, now = Date.now() } = {}) {
  const body = { plate: form.plate, reason: form.reason || 'other', priority: form.priority || 'normal' }
  if (form.note?.trim()) body.note = form.note.trim()
  const expires = expiryFromDate(form.expires, now)
  if (expires) body.expires_at = expires
  if (canShare && form.shared) body.shared = true
  return body
}

/** PATCH body: only what differs from the entry. */
export function entryChanges(entry, form, { canShare = false, now = Date.now() } = {}) {
  const changes = {}
  const note = form.note?.trim() || null
  if (note !== (entry.note || null)) changes.note = note
  if ((form.reason || 'other') !== entry.reason) changes.reason = form.reason || 'other'
  if ((form.priority || 'normal') !== entry.priority) changes.priority = form.priority || 'normal'
  if (form.expires !== dateInput(entry.expires_at)) changes.expires_at = expiryFromDate(form.expires, now)
  if (canShare && Boolean(form.shared) !== Boolean(entry.shared)) changes.shared = Boolean(form.shared)
  return changes
}

/** The form filled from an entry (for editing). */
export function entryForm(entry) {
  return {
    plate: entry?.plate || '',
    note: entry?.note || '',
    reason: entry?.reason || 'other',
    priority: entry?.priority || 'normal',
    expires: dateInput(entry?.expires_at),
    shared: Boolean(entry?.shared),
  }
}

/** The headline of an alert banner: "Mức cao · Xe mất cắp", or null for an old event. */
export function alertHeadline(alert) {
  if (!alert?.priority) return null
  return [`Mức ${WATCH_PRIORITIES[alert.priority]?.toLowerCase() || alert.priority}`, alert.reason && alert.reason !== 'other' ? WATCH_REASONS[alert.reason] : null]
    .filter(Boolean)
    .join(' · ')
}

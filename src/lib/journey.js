// Journeys of a plate across cameras (GET /plates/{plate}/journey): query building and wording.

import { formatNumber } from './format.js'

/**
 * Default map centre when no camera has a location yet: Balneário Camboriú (SC, Brazil), where
 * the project's cameras are. The recognition model reads Brazilian plates (ICPR LRLPR).
 */
export const DEFAULT_CENTER = [-26.9906, -48.6348]

/** Time zones offered for footage times and for showing journey times. */
export const TIME_ZONES = [
  { id: 'America/Sao_Paulo', label: 'Giờ Brasília (UTC−3)', offset: '-03:00' },
  { id: 'Asia/Ho_Chi_Minh', label: 'Giờ Việt Nam (UTC+7)', offset: '+07:00' },
  { id: 'UTC', label: 'UTC', offset: 'Z' },
]
export const BRAZIL_TZ = TIME_ZONES[0].id

/** "dd/mm hh:mm:ss" of an instant in a time zone (default: Brasília). */
export const zonedClock = (iso, timeZone = BRAZIL_TZ) =>
  new Date(iso).toLocaleString('vi-VN', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit' })

/** "hh:mm:ss" of an instant in a time zone (default: Brasília). */
export const zonedTime = (iso, timeZone = BRAZIL_TZ) =>
  new Date(iso).toLocaleTimeString('vi-VN', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit' })

/** ISO instant of a <input type="datetime-local"> value read in a zone of TIME_ZONES; null if empty. */
export function zonedToIso(local, zoneId = BRAZIL_TZ) {
  if (!local) return null
  const zone = TIME_ZONES.find((z) => z.id === zoneId) || TIME_ZONES[0]
  const withSeconds = local.length === 16 ? `${local}:00` : local
  return new Date(`${withSeconds}${zone.offset}`).toISOString()
}

/** The datetime-local value ("YYYY-MM-DDTHH:mm:ss") of an instant in a zone of TIME_ZONES. */
export function isoToZoned(iso, zoneId = BRAZIL_TZ) {
  if (!iso) return ''
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: zoneId, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(iso)).map((p) => [p.type, p.value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`
}

/**
 * Brazilian plates of one vehicle before and after the Mercosul conversion: the old plate's
 * fifth character (a digit d) becomes the letter 'A'+d (ABC1234 -> ABC1C34).
 */
export function isMercosulPair(a, b) {
  const x = cleanPlate(a), y = cleanPlate(b)
  if (x.length !== 7 || y.length !== 7 || x === y) return false
  if (x.slice(0, 4) !== y.slice(0, 4) || x.slice(5) !== y.slice(5)) return false
  const digit = (c) => (/[0-9]/.test(c) ? Number(c) : /[A-J]/.test(c) ? c.charCodeAt(0) - 65 : -1)
  return x[4] !== y[4] && digit(x[4]) >= 0 && digit(x[4]) === digit(y[4])
}

/**
 * How an approximate journey point matched: "model phân vân" when the model weighed the
 * plate as another reading (reason 'alternative'), "biển cũ ↔ Mercosul" when the read is the
 * other form of the query, else "khác N ký tự" ('' for the plate itself).
 */
export const matchText = (query, plate, distance, reason = null, probability = null) =>
  reason === 'alternative' && typeof probability === 'number'
    ? 'model phân vân'
    : isMercosulPair(query, plate) ? 'biển cũ ↔ Mercosul' : distanceText(distance)

/**
 * Badge of a journey point. With "Gần đúng" on, the searched plate itself says "Khớp hoàn toàn"
 * (its other Mercosul form too: the API treats both as one plate) and every other reading says
 * "Khớp gần đúng" with how it differs. Exact searches only flag the Mercosul form. null: no badge.
 */
export function matchBadge(query, point, fuzzy) {
  const mercosul = isMercosulPair(query, point.plate)
  if (!fuzzy) return mercosul ? { text: 'Biển cũ ↔ Mercosul', tone: 'info' } : null
  if (cleanPlate(point.plate) === cleanPlate(query)) return { text: 'Khớp hoàn toàn', tone: 'success' }
  if (mercosul) return { text: 'Khớp hoàn toàn · biển cũ ↔ Mercosul', tone: 'success' }
  const how = matchText(query, point.plate, point.match_distance, point.match_reason, point.match_probability)
  return { text: how ? `Khớp gần đúng · ${how}` : 'Khớp gần đúng', tone: 'warning' }
}

/** Normalise a typed plate the way the API does: uppercase without spaces, hyphens or dots. */
export const cleanPlate = (text) => String(text || '').toUpperCase().replace(/[\s.-]+/g, '')

/** API path of a journey; sources 'all' | 'live' | 'upload'; from/to are Date or ISO strings (optional). */
export function journeyPath(plate, { fuzzy = false, sources = 'all', from, to } = {}) {
  const query = new URLSearchParams()
  if (fuzzy) query.set('match', 'fuzzy')
  if (sources && sources !== 'all') query.set('sources', sources)
  if (from) query.set('captured_from', new Date(from).toISOString())
  if (to) query.set('captured_to', new Date(to).toISOString())
  const tail = query.toString()
  return `/api/v2/plates/${encodeURIComponent(cleanPlate(plate))}/journey${tail ? `?${tail}` : ''}`
}

/** "45 giây", "12 phút", "2 giờ 5 phút", "3 ngày 4 giờ". */
export function formatGap(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0))
  if (s < 60) return `${s} giây`
  const minutes = Math.round(s / 60)
  if (minutes < 60) return `${minutes} phút`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return minutes % 60 ? `${hours} giờ ${minutes % 60} phút` : `${hours} giờ`
  const days = Math.floor(hours / 24)
  return hours % 24 ? `${days} ngày ${hours % 24} giờ` : `${days} ngày`
}

/** "850 m" or "3,4 km" (Vietnamese decimal comma). */
export function formatDistance(meters) {
  if (meters === null || meters === undefined) return null
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km`
}

const REASONS = {
  too_fast: 'tốc độ vô lý',
  overlap: 'hai camera thấy cùng lúc',
}

/** One line for the leg between two points, e.g. "+5 phút · 2,7 km · 33 km/h". */
export function legText(leg) {
  if (!leg) return ''
  const parts = []
  parts.push(leg.gap_seconds < 0 ? `trùng ${formatGap(-leg.gap_seconds)}` : `+${formatGap(leg.gap_seconds)}`)
  const distance = formatDistance(leg.distance_m)
  if (distance) parts.push(distance)
  else parts.push('chưa rõ khoảng cách')
  if (leg.speed_kmh !== null && leg.speed_kmh !== undefined)
    parts.push(`${formatNumber(Math.round(leg.speed_kmh))} km/h`)
  return parts.join(' · ')
}

/** Why a leg is flagged, in Vietnamese; '' when it is plausible. */
export const legWarning = (leg) => (leg?.implausible ? (leg.reasons || []).map((r) => REASONS[r] || r).join(', ') : '')

/** "khác 1 ký tự" for fuzzy matches; '' for exact ones. */
export const distanceText = (distance) => (distance ? `khác ${distance} ký tự` : '')

/** Positions [lat, lng] of the points that have a camera location, in journey order. */
export const pathPositions = (points) =>
  points.filter((point) => point.camera.location).map((point) => [point.camera.location.latitude, point.camera.location.longitude])

/** "Đông", "Đông Bắc"... for a compass heading in degrees. */
export function headingText(degrees) {
  if (degrees === null || degrees === undefined) return ''
  const names = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc']
  return names[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]
}

/** The API body of an edited location, or null when nothing usable was entered. */
export function locationBody(value) {
  if (!value || value.latitude === null || value.longitude === null || value.latitude === undefined || value.longitude === undefined)
    return null
  const heading = value.heading === null || value.heading === undefined || value.heading === '' ? undefined : Math.round(Number(value.heading)) % 360
  return {
    latitude: Number(value.latitude),
    longitude: Number(value.longitude),
    ...(value.name?.trim() ? { name: value.name.trim() } : {}),
    ...(heading === undefined ? {} : { heading }),
  }
}

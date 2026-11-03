// Journeys of a plate across cameras (GET /plates/{plate}/journey): query building and wording.

/** Default map centre (Da Nang) when no camera has a location yet. */
export const DEFAULT_CENTER = [16.0544, 108.2022]

/** Normalise a typed plate the way the API does: uppercase without spaces, hyphens or dots. */
export const cleanPlate = (text) => String(text || '').toUpperCase().replace(/[\s.-]+/g, '')

/** API path of a journey; from/to are Date or ISO strings (optional). */
export function journeyPath(plate, { fuzzy = false, from, to } = {}) {
  const query = new URLSearchParams()
  if (fuzzy) query.set('match', 'fuzzy')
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
    parts.push(`${Math.round(leg.speed_kmh).toLocaleString('vi-VN')} km/h`)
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

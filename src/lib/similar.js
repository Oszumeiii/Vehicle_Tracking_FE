import { cleanPlate } from './journey.js'
import { formatClock, formatNumber, formatTimecode } from './format.js'

/**
 * "Có thể đọc thành" (GET /plates/{plate}/similar): the other ways a plate could have been read —
 * the readings the model weighed for a read, then the plate with one character replaced by the one
 * the OCR models confuse most (6/8, I/T, H/M...) — and which of them were read in the camera or
 * video being looked at. Changes are { index, from, to, rank, mercosul }.
 */

/** One changed character, "M→H"; the other Brazilian format of the same plate, "biển cũ ↔ Mercosul". */
export const changeText = (change) => (change.mercosul ? 'biển cũ ↔ Mercosul' : `${change.from}→${change.to}`)

/** Every change of a reading, for a line of text. */
export const changesText = (changes = []) => changes.map(changeText).join(', ')

/** Short form for a badge: "≈ M→H"; only the other format of the plate: "cùng xe (Mercosul)". */
export function changesBadge(changes = []) {
  const real = changes.filter((change) => !change.mercosul)
  if (real.length) return `≈ ${real.map(changeText).join(', ')}`
  return changes.length ? 'cùng xe (Mercosul)' : ''
}

/** Places of the characters a reading changes (to highlight them). */
export const changedPlaces = (changes = []) => new Set(changes.filter((change) => !change.mercosul).map((change) => change.index))

/**
 * Why a reading is listed, briefly: "model cũng cân nhắc" for the model's own (most likely first;
 * its share of the beam is not shown, it is not a chance of being right), else "M→H".
 */
export function readingNote(variant) {
  if (variant.source === 'model') return 'model cũng cân nhắc'
  return changesText(variant.changes)
}

/**
 * Where a plate was seen in the scope: "2 lượt · 19:02:28", or the position in the video for a
 * replayed or uploaded video ("2 lượt · video 1:23"); null when it was not seen.
 */
export function seenText(item, { video = false } = {}) {
  if (!item?.reads) return null
  const when = video && Number.isFinite(item.start_seconds)
    ? `video ${formatTimecode(item.start_seconds, { tenths: false })}`
    : item.last_seen ? formatClock(item.last_seen) : null
  return [`${formatNumber(item.reads)} lượt`, when].filter(Boolean).join(' · ')
}

/** The first `count` readings and the rest, shown on request. */
export const splitReadings = (variants = [], count = 5) => ({ shown: variants.slice(0, count), rest: variants.slice(count) })

/** A 7-character plate in its other Brazilian format (ABC1234 <-> ABC1C34), else null. */
export function plateTwin(plate) {
  if (!plate || plate.length !== 7) return null
  const c = plate[4]
  if (c >= '0' && c <= '9') return plate.slice(0, 4) + String.fromCharCode(c.charCodeAt(0) + 17) + plate.slice(5)
  if (c >= 'A' && c <= 'J') return plate.slice(0, 4) + String.fromCharCode(c.charCodeAt(0) - 17) + plate.slice(5)
  return null
}

/** A summary ready for checking reads as they arrive: every spelling and what tells it from the plate. */
export function prepareSummary(summary) {
  if (!summary) return null
  const byText = new Map()
  const add = (text, changes) => {
    if (!byText.has(text)) byText.set(text, changes)
    const twin = plateTwin(text)
    if (twin && !byText.has(twin)) byText.set(twin, [...changes, { index: 4, from: text[4], to: twin[4], rank: null, mercosul: true }])
  }
  add(summary.plate, [])
  for (const variant of summary.variants || []) add(variant.plate, variant.changes || [])
  return { ...summary, byText }
}

/**
 * How a newly read plate matches a prepared summary: { changes } ([] for the searched plate
 * itself), or null when it is none of its readings.
 */
export function matchOfRead(text, summary) {
  const plate = cleanPlate(text)
  if (!summary?.byText || !plate) return null
  const changes = summary.byText.get(plate)
  return changes ? { changes } : null
}

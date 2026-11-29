import { formatTimecode } from './format.js'
import { plateSimilarity } from './plate.js'
import { matchOfRead } from './similar.js'

/** Results a reviewer threw out: their OCR text must never be offered as a match. */
const NO_PLATE = new Set(['rejected', 'unreadable'])
export const isSearchable = (reviewStatus) => !NO_PLATE.has(reviewStatus)

/** How well a result's plate matches what was searched (null when nothing was searched). */
export function matchFor(query, plate, searchable = true) {
  const similarity = query && plate && searchable ? plateSimilarity(query, plate) : 0
  return { similarity, match: similarity === 100 ? 'exact' : similarity >= 80 ? 'near' : null }
}

const ORDER = { exact: 0, lookalike: 1, near: 2 }

/** Exact matches first, then the other readings of the plate, then near ones; then by similarity, in video order. */
export const rankSegments = (segments) => [...segments].sort((a, b) =>
  (ORDER[a.match] ?? 3) - (ORDER[b.match] ?? 3) || b.similarity - a.similarity || a.startSeconds - b.startSeconds)

/**
 * A result whose plate is one of the searched plate's other readings (summary: lib/similar.js
 * prepareSummary, characters the OCR models confuse most): match 'lookalike' with its `changes`.
 * The plate's other Brazilian format is the same vehicle: exact. Thrown-out results never match.
 */
export function withLookalike(segment, summary) {
  if (!summary || !segment.searchable || segment.match === 'exact') return segment
  const found = matchOfRead(segment.plate, summary)
  if (!found) return segment
  const misread = found.changes.some((change) => !change.mercosul)
  return { ...segment, match: misread ? 'lookalike' : 'exact', changes: found.changes }
}

/**
 * Every page of a paged list ({ items, total }). Stops early, and says so, when a page comes back
 * empty before the total is reached (the list changed while loading).
 */
export async function loadAllPages(fetchPage, pageSize = 200) {
  const items = []
  let total = Infinity
  while (items.length < total) {
    const page = await fetchPage({ limit: pageSize, offset: items.length })
    total = Number(page?.total ?? 0)
    const batch = page?.items || []
    if (!batch.length) break
    items.push(...batch)
  }
  return { items, total: Number.isFinite(total) ? total : items.length, complete: items.length >= total }
}

/**
 * Where a plate search should go, from the open video's ranked results and the uploads search
 * (match=contains). Order: an exact match here, another reading of the plate here (a character
 * the models confuse), an exact match in another video, a near match here, a plate containing the
 * query in another video. Null: not found.
 */
export function firstChoice({ query, ranked, jobId, uploads }) {
  const best = ranked[0]
  if (best?.match === 'exact') return { segment: best, kind: 'exact' }
  const lookalike = ranked.find((segment) => segment.match === 'lookalike')
  if (lookalike) return { segment: lookalike, kind: 'lookalike' }
  const elsewhere = (uploads || []).filter((item) => item.job_id && item.job_id !== jobId)
  const exact = elsewhere.find((item) => item.effective_text === query)
  if (exact) return { item: exact, kind: 'exact' }
  if (best?.match === 'near') return { segment: best, kind: 'near' }
  if (elsewhere[0]) return { item: elsewhere[0], kind: 'contains' }
  return null
}

/** The toast that tells how the plate was found. */
export function foundMessage({ query, kind, plate, seconds, mediaName, count = 1, changes = '' }) {
  const at = `lúc ${formatTimecode(seconds)}`
  const where = mediaName ? ` trong "${mediaName}"` : ''
  if (kind === 'exact') return `Tìm thấy ${query}${where} ${at} (khớp chính xác${count > 1 ? `, ${count} lượt` : ''}).`
  if (kind === 'contains') return `Tìm thấy ${plate} (có chứa ${query})${where} ${at}.`
  if (kind === 'lookalike') return `Không có biển khớp chính xác với ${query}. Gần giống (ký tự model hay nhầm): ${plate}${changes ? ` (${changes})` : ''}${where} ${at}.`
  return `Không có biển khớp chính xác với ${query}. Gần đúng nhất: ${plate}${where} ${at}.`
}

/**
 * The appearance to play when the selected one ends, or null to pause there. Only while the user
 * is going through the list (not after a search or a link opened one plate), and after a search
 * only on to another match: never on to an unrelated plate.
 */
export function nextToAutoplay({ shown, activeId, browsing, autoplayNext, query }) {
  if (!autoplayNext || !browsing) return null
  const index = shown.findIndex((segment) => segment.id === activeId)
  const next = index >= 0 ? shown[index + 1] : null
  if (!next || (query && !next.match)) return null
  return next
}

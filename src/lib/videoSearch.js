import { formatTimecode } from './format.js'
import { plateSimilarity } from './plate.js'

/** Results a reviewer threw out: their OCR text must never be offered as a match. */
const NO_PLATE = new Set(['rejected', 'unreadable'])
export const isSearchable = (reviewStatus) => !NO_PLATE.has(reviewStatus)

/** How well a result's plate matches what was searched (null when nothing was searched). */
export function matchFor(query, plate, searchable = true) {
  const similarity = query && plate && searchable ? plateSimilarity(query, plate) : 0
  return { similarity, match: similarity === 100 ? 'exact' : similarity >= 80 ? 'near' : null }
}

/** Best match first, then in video order. */
export const rankSegments = (segments) => [...segments].sort((a, b) => b.similarity - a.similarity || a.startSeconds - b.startSeconds)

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
 * (match=contains). Order: an exact match here, an exact match in another video, a near match
 * here, a plate containing the query in another video. Null means: try the approximate search.
 */
export function firstChoice({ query, ranked, jobId, uploads }) {
  const best = ranked[0]
  if (best?.match === 'exact') return { segment: best, kind: 'exact' }
  const elsewhere = (uploads || []).filter((item) => item.job_id && item.job_id !== jobId)
  const exact = elsewhere.find((item) => item.effective_text === query)
  if (exact) return { item: exact, kind: 'exact' }
  if (best?.match === 'near') return { segment: best, kind: 'near' }
  if (elsewhere[0]) return { item: elsewhere[0], kind: 'contains' }
  return null
}

/**
 * From the approximate search (match=fuzzy, which folds look-alike characters such as O/Q/D/0):
 * a result in the open video first, so the screen does not jump away, then another video.
 */
export function fuzzyChoice({ ranked, jobId, nearby }) {
  for (const item of nearby || []) {
    if (item.job_id !== jobId) continue
    const segment = ranked.find((candidate) => candidate.rawId === item.id)
    if (segment) return { segment, kind: 'fuzzy' }
  }
  const item = (nearby || []).find((candidate) => candidate.job_id && candidate.job_id !== jobId)
  return item ? { item, kind: 'fuzzy' } : null
}

/** The toast that tells how the plate was found. */
export function foundMessage({ query, kind, plate, seconds, mediaName, count = 1 }) {
  const at = `lúc ${formatTimecode(seconds)}`
  const where = mediaName ? ` trong "${mediaName}"` : ''
  if (kind === 'exact') return `Tìm thấy ${query}${where} ${at} (khớp chính xác${count > 1 ? `, ${count} lượt` : ''}).`
  if (kind === 'contains') return `Tìm thấy ${plate} (có chứa ${query})${where} ${at}.`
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

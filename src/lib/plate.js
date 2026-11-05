/** Plate text helpers shared by video search, live and results. */

/** Same rule as the backend (uppercase, no spaces/hyphens), plus dots typed as "51A-123.45". */
export function normalizePlate(value) {
  return (value || '').replace(/[\s.-]+/gu, '').toUpperCase()
}

export function editDistance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++)
      current.push(Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)))
    previous = current
  }
  return previous[b.length]
}

/** 'exact', 'near' (one character off) or null, comparing normalised plates. */
export function plateMatch(candidate, target) {
  const a = normalizePlate(candidate)
  const b = normalizePlate(target)
  if (!a || !b) return null
  if (a === b) return 'exact'
  return editDistance(a, b) === 1 ? 'near' : null
}

/** 0–100 similarity used to rank results against a searched plate (100 = identical). */
export function plateSimilarity(query, plate) {
  const q = (query || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  const p = (plate || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  if (!q || !p) return 0
  if (q === p) return 100
  if (p.includes(q) || q.includes(p)) return Math.round(80 + (20 * Math.min(q.length, p.length)) / Math.max(q.length, p.length))
  return Math.max(0, Math.round((1 - editDistance(q, p) / Math.max(q.length, p.length)) * 100))
}

/** What a reviewer typed, as the API stores it: letters and digits only, uppercase. */
export function cleanPlateInput(value) {
  return (value || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
}

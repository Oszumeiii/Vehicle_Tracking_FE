import { cleanPlate } from './journey.js'

/**
 * Approximate search by look-alike characters (GET /plates/{plate}/similar, match=similar):
 * texts and checks for the plates that differ from the searched one only in characters a
 * reader confuses (I/1, B/8, 6/8...).
 */

const WHY = { shape: 'giống hình', ocr: 'model hay nhầm' }

/** Why two characters are confused: "giống hình", "model hay nhầm" or both. */
export const kindsText = (kinds = []) => kinds.filter((kind) => WHY[kind]).map((kind) => WHY[kind]).join(', ')

/** One changed character, "I→1 (giống hình)"; the Mercosul fifth character, "biển cũ ↔ Mercosul". */
export function changeText(change) {
  if (change.kinds?.includes('mercosul')) return 'biển cũ ↔ Mercosul'
  const why = kindsText(change.kinds)
  return `${change.from}→${change.to}${why ? ` (${why})` : ''}`
}

/** Every change of a plate, for a line of text. */
export const changesText = (changes = []) => changes.map(changeText).join(', ')

/** Short form for a badge: "≈ I→1", "≈ B→8, I→1"; the same vehicle's other format: "cùng xe (Mercosul)". */
export function changesBadge(changes = []) {
  const real = changes.filter((change) => !change.kinds?.includes('mercosul'))
  if (real.length) return `≈ ${real.map((change) => `${change.from}→${change.to}`).join(', ')}`
  return changes.length ? 'cùng xe (Mercosul)' : ''
}

/** The summary's other plates by how many characters they change: the same vehicle, one, more. */
export function similarTiers(similar = []) {
  return {
    same: similar.filter((item) => item.changed === 0),
    one: similar.filter((item) => item.changed === 1),
    more: similar.filter((item) => item.changed >= 2),
  }
}

/** Places of the characters a plate changes (to highlight them). */
export const changedPlaces = (changes = []) => new Set(changes.map((change) => change.index))

const value = (c) => (/[0-9]/.test(c) ? Number(c) : /[A-J]/.test(c) ? c.charCodeAt(0) - 65 : -1)
const mercosulCharacters = (a, b) => /[0-9]/.test(a) !== /[0-9]/.test(b) && value(a) >= 0 && value(a) === value(b)

/** A summary ready for checking reads as they arrive (its spellings and pairs as lookups). */
export function prepareSummary(summary) {
  if (!summary) return null
  return {
    ...summary,
    spellingSet: new Set(summary.spellings || []),
    pairKinds: new Map((summary.pairs || []).map((item) => [item.pair, item.kinds])),
  }
}

/**
 * How a newly read plate matches a prepared summary: { changes } ([] for the searched plate
 * itself), or null when it is none of the spellings looked up.
 */
export function matchOfRead(text, summary) {
  const plate = cleanPlate(text)
  if (!summary || !plate) return null
  if (plate === summary.plate) return { changes: [] }
  if (!summary.spellingSet?.has(plate) || plate.length !== summary.plate.length) return null
  const changes = []
  for (let index = 0; index < plate.length; index++) {
    const from = summary.plate[index], to = plate[index]
    if (from === to) continue
    const kinds = index === 4 && plate.length === 7 && mercosulCharacters(from, to)
      ? ['mercosul']
      : summary.pairKinds?.get([from, to].sort().join('')) || []
    changes.push({ index, from, to, kinds })
  }
  return { changes }
}

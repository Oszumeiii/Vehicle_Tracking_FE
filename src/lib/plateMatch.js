import { cleanPlate, isMercosulPair } from './journey.js'

/** Alternatives below this share of the decoder's beam are not offered (as the API keeps them). */
const MIN_ALTERNATIVE = 0.02

export const percent = (probability) => `${Math.round(Number(probability) * 100)}%`

/**
 * The readings the OCR decoder weighed for one result (GET /recognition-results/{id}):
 * [{ text, probability }], the chosen reading first. [] for results read before the
 * decoder kept them, and for the greedy decoder.
 */
export function modelReadings(detail) {
  const predictions = detail?.predictions || []
  const joint = predictions.find((prediction) => prediction.variant === 'joint') || predictions[0]
  const candidates = joint?.decoding?.candidates
  if (!Array.isArray(candidates)) return []
  return candidates
    .map((candidate) => ({ text: cleanPlate(candidate.text), probability: Number(candidate.probability) || 0 }))
    .filter((reading) => reading.text)
}

/** The model's other readings worth offering a reviewer: not the plate shown, from 2%, at most 4. */
export function alternativeReadings(detail, plate) {
  const shown = cleanPlate(plate)
  return modelReadings(detail)
    .slice(1)
    .filter((reading) => reading.text !== shown && reading.probability >= MIN_ALTERNATIVE)
    .slice(0, 4)
}

/** Places where `text` differs from `base` (plates of equal length only): [{ index, from, to }]. */
export function changedCharacters(base, text) {
  const a = cleanPlate(base), b = cleanPlate(text)
  if (!a || a.length !== b.length) return []
  return [...b].flatMap((to, index) => (a[index] === to ? [] : [{ index, from: a[index], to }]))
}

/**
 * Why a result matched an approximate search (the API's match_reason), as a short badge
 * `text`, a longer `title` and a badge `tone`; null when the read is the searched plate.
 * item: { plate, matchReason, matchProbability, matchDistance }; query: the searched plate.
 */
export function matchLabel(item, query) {
  const searched = cleanPlate(query)
  const { plate, matchReason: reason, matchProbability: probability, matchDistance: distance } = item
  if (reason === 'alternative' && typeof probability === 'number')
    return {
      text: `model phân vân ${percent(probability)}`,
      title: `Máy đọc ra ${plate}, nhưng model cũng cân nhắc ${searched} (${percent(probability)})`,
      tone: 'info',
    }
  if (reason === 'same' || isMercosulPair(searched, plate))
    return distance ? { text: 'biển cũ ↔ Mercosul', title: 'Cùng một xe: biển cũ và biển Mercosul đã đổi', tone: 'neutral' } : null
  if (!distance) return null
  const changes = changedCharacters(searched, plate).map((change) => `${change.from}→${change.to}`).join(', ')
  const text = `lệch ${distance}${changes ? `: ${changes}` : ''}`
  return reason === 'confusable'
    ? { text: `${text} (hay nhầm)`, title: 'Lệch một ký tự thuộc cặp mà model hay đọc nhầm (đo trên dữ liệu ICPR)', tone: 'warning' }
    : { text, title: 'Số ký tự khác so với biển đang tìm', tone: 'warning' }
}

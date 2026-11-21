// Zoom and pan of a picture that fills its frame, in fractions of the frame (resize-safe).
//
// A view is { scale, x, y }: the content is drawn `scale` times larger and moved by (x, y),
// x and y being fractions of the frame's width and height (CSS translate(x*100%, y*100%) then
// scale(scale), origin top-left). The frame is always covered: -(scale - 1) <= x, y <= 0.

export const FIT = Object.freeze({ scale: 1, x: 0, y: 0 })

const limit = (value, low, high) => Math.min(high, Math.max(low, value))

/** The view moved back inside the frame, scale kept within [1, max]. */
export function clampView({ scale, x, y }, max = 6) {
  const s = limit(Number.isFinite(scale) ? scale : 1, 1, max)
  return { scale: s, x: limit(Number.isFinite(x) ? x : 0, 1 - s, 0), y: limit(Number.isFinite(y) ? y : 0, 1 - s, 0) }
}

/** Zoom by `factor` keeping the frame point (px, py), in fractions, where it is on screen. */
export function zoomAt(view, factor, px = 0.5, py = 0.5, max = 6) {
  const scale = limit(view.scale * factor, 1, max)
  const ratio = scale / view.scale
  return clampView({ scale, x: px - (px - view.x) * ratio, y: py - (py - view.y) * ratio }, max)
}

/** Move by (dx, dy) fractions of the frame. */
export function panBy(view, dx, dy, max = 6) {
  return clampView({ scale: view.scale, x: view.x + dx, y: view.y + dy }, max)
}

/**
 * A view centred on box [x1, y1, x2, y2] (fractions of the content) so that the box fills
 * about `share` of the frame's width, at least `least` times and at most `max`.
 */
export function focusView(box, { share = 0.4, least = 2, max = 6 } = {}) {
  if (!Array.isArray(box) || box.length !== 4 || !box.every(Number.isFinite)) return FIT
  const [x1, y1, x2, y2] = box
  const width = Math.max(x2 - x1, 1e-6)
  const scale = limit(share / width, least, max)
  const cx = (x1 + x2) / 2
  const cy = (y1 + y2) / 2
  return clampView({ scale, x: 0.5 - cx * scale, y: 0.5 - cy * scale }, max)
}

/** The CSS transform of a view (apply with transform-origin 0 0 on a box the size of the frame). */
export function viewTransform({ scale, x, y }) {
  return `translate(${x * 100}%, ${y * 100}%) scale(${scale})`
}

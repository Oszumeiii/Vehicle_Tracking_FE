import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FIT, clampView, focusView, panBy, viewTransform, zoomAt } from '../src/lib/zoom.js'
import { secondsBehind, stepWithin } from '../src/lib/livePlayback.js'

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`)
/** Where a content point (fractions) lands in the frame under a view. */
const onScreen = (view, px, py) => [view.x + px * view.scale, view.y + py * view.scale]

test('a view always covers the frame and stays within the zoom limits', () => {
  assert.deepEqual(clampView({ scale: 0.5, x: 0.3, y: -2 }), FIT)
  assert.deepEqual(clampView({ scale: 9, x: 1, y: -9 }, 6), { scale: 6, x: 0, y: -5 })
  assert.deepEqual(clampView({ scale: Number.NaN, x: Number.NaN, y: 0 }), FIT)
})

test('zooming keeps the point under the cursor in place, and zooming out returns to the whole frame', () => {
  const zoomed = zoomAt(FIT, 2, 0.75, 0.25)
  assert.equal(zoomed.scale, 2)
  const [sx, sy] = onScreen(zoomed, 0.75, 0.25)
  close(sx, 0.75)
  close(sy, 0.25)
  assert.deepEqual(zoomAt(zoomed, 0.25, 0.1, 0.9), FIT)
  assert.equal(zoomAt(FIT, 100).scale, 6, 'capped at the maximum')
})

test('panning moves the picture but never past its edges', () => {
  const zoomed = zoomAt(FIT, 3, 0.5, 0.5)
  const moved = panBy(zoomed, 0.1, -0.1)
  close(moved.x, zoomed.x + 0.1)
  close(moved.y, zoomed.y - 0.1)
  assert.deepEqual(panBy(zoomed, 10, 10), { scale: 3, x: 0, y: 0 })
  assert.deepEqual(panBy(zoomed, -10, -10), { scale: 3, x: -2, y: -2 })
  assert.deepEqual(panBy(FIT, 0.3, 0.3), FIT, 'nothing to move at 100%')
})

test('a focused view centres the plate and enlarges it', () => {
  const plate = [0.45, 0.6, 0.55, 0.65] // 10% of the frame wide
  const view = focusView(plate)
  close(view.scale, 4) // 40% of the width
  const [cx, cy] = onScreen(view, 0.5, 0.625)
  close(cx, 0.5)
  close(cy, 0.5)
  // Near a corner the view stops at the edge instead of showing beyond the picture.
  const corner = focusView([0.9, 0.9, 0.98, 0.98])
  assert.deepEqual([corner.x, corner.y], [1 - corner.scale, 1 - corner.scale])
  assert.equal(focusView([0.1, 0.1, 0.9, 0.2]).scale, 2, 'a wide box still gets the least zoom')
  assert.equal(focusView([0.5, 0.5, 0.501, 0.501]).scale, 6, 'a tiny box is capped')
  assert.deepEqual(focusView(null), FIT)
})

test('the transform translates by fractions of the frame, then scales', () => {
  assert.equal(viewTransform({ scale: 2, x: -0.5, y: -0.25 }), 'translate(-50%, -25%) scale(2)')
})

test('a paused viewer is told how far behind recognition it is, also across a loop', () => {
  assert.equal(secondsBehind(40, 52, 60), 12)
  assert.equal(secondsBehind(59, 1, 60), 2, 'recognition already started the next pass')
  assert.equal(secondsBehind(59, 1, 60, false), 0, 'a file played once does not wrap')
  assert.equal(secondsBehind(30, 20, 60), 0, 'never negative')
  assert.equal(secondsBehind(Number.NaN, 20, 60), null)
})

test('stepping back and forward stays within what is available', () => {
  assert.equal(stepWithin(12, -5, 0, 30), 7)
  assert.equal(stepWithin(3, -5, 0, 30), 0)
  assert.equal(stepWithin(28, 5, 0, 30), 30, 'not past the live position')
  assert.equal(stepWithin(28, 5, 0, undefined), 33)
  assert.equal(stepWithin(10, -5, 8, 6), 8, 'an end before the start keeps the start')
})

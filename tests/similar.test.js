import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changeText, changedPlaces, changesBadge, changesText, matchOfRead, plateTwin, prepareSummary, readingNote, seenText, splitReadings } from '../src/lib/similar.js'

const change = (index, from, to, extra = {}) => ({ index, from, to, rank: null, mercosul: false, ...extra })

test('changed characters, and why a reading is listed', () => {
  assert.equal(changeText(change(0, 'M', 'H', { rank: 3 })), 'M→H')
  assert.equal(changeText(change(4, 'B', '1', { mercosul: true })), 'biển cũ ↔ Mercosul')
  assert.equal(changesText([change(0, 'M', 'H'), change(4, 'B', '1', { mercosul: true })]), 'M→H, biển cũ ↔ Mercosul')
  assert.equal(changesBadge([change(0, 'M', 'H')]), '≈ M→H')
  assert.equal(changesBadge([change(4, 'B', '1', { mercosul: true })]), 'cùng xe (Mercosul)')
  assert.equal(changesBadge([]), '')
  assert.deepEqual([...changedPlaces([change(0, 'M', 'H'), change(4, 'B', '1', { mercosul: true })])], [0])
  assert.equal(readingNote({ source: 'model', probability: 0.463, changes: [change(1, 'L', 'U')] }), 'L→U')
  assert.equal(readingNote({ source: 'model', probability: 0.2, changes: [change(1, 'L', 'U'), change(5, '1', '7')] }), 'L→U, 1→7')
  assert.equal(readingNote({ source: 'lookalike', probability: null, changes: [change(0, 'M', 'H', { rank: 3 })] }), 'M→H')
})

test('where a reading was seen, and the first five readings', () => {
  assert.equal(seenText({ reads: 0 }), null)
  assert.equal(seenText(null), null)
  assert.match(seenText({ reads: 2, last_seen: '2026-11-21T12:02:28Z' }), /^2 lượt · \d\d:\d\d:\d\d$/)
  assert.equal(seenText({ reads: 1, start_seconds: 83, last_seen: '2026-11-21T12:02:28Z' }, { video: true }), '1 lượt · video 01:23')
  const { shown, rest } = splitReadings(['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((plate) => ({ plate })))
  assert.deepEqual([shown.length, rest.length], [5, 2])
})

test('reads arriving live match the plate, its readings and their other Brazilian format', () => {
  assert.equal(plateTwin('MIL3B15'), 'MIL3115')
  assert.equal(plateTwin('MIL3115'), 'MIL3B15')
  assert.equal(plateTwin('MIL3R15'), null)
  assert.equal(plateTwin('ABC12'), null)
  const summary = prepareSummary({
    plate: 'MIL3B15',
    variants: [
      { plate: 'HIL3B15', source: 'lookalike', changes: [change(0, 'M', 'H', { rank: 3 })] },
      { plate: 'MIL3D15', source: 'lookalike', changes: [change(4, 'B', 'D', { rank: 4 })] },
    ],
  })
  assert.deepEqual(matchOfRead('mil-3b15', summary), { changes: [] })
  assert.deepEqual(matchOfRead('MIL3115', summary).changes.map(changeText), ['biển cũ ↔ Mercosul'])
  assert.deepEqual(matchOfRead('HIL3B15', summary).changes.map(changeText), ['M→H'])
  assert.deepEqual(matchOfRead('HIL3115', summary).changes.map(changeText), ['M→H', 'biển cũ ↔ Mercosul'])
  assert.deepEqual(matchOfRead('MIL3315', summary).changes.map(changeText), ['B→D', 'biển cũ ↔ Mercosul'])
  assert.equal(matchOfRead('MIL3X15', summary), null)
  assert.equal(matchOfRead('', summary), null)
  assert.equal(matchOfRead('MIL3B15', null), null)
})

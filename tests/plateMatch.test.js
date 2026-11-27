import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alternativeReadings, changedCharacters, matchLabel, modelReadings, percent } from '../src/lib/plateMatch.js'
import { matchText } from '../src/lib/journey.js'

const detail = (candidates, variant = 'joint') => ({
  predictions: [{ variant, decoding: candidates === undefined ? null : { plate_text: 'BAK9480', candidates } }],
})

test("a result's model readings come from its joint prediction, best first; older results have none", () => {
  const readings = [
    { text: 'BAK9480', probability: 0.55 },
    { text: 'bak-5495', probability: 0.3 },
    { text: 'BAK9486', probability: 0.01 },
  ]
  assert.deepEqual(modelReadings(detail(readings)), [
    { text: 'BAK9480', probability: 0.55 },
    { text: 'BAK5495', probability: 0.3 },
    { text: 'BAK9486', probability: 0.01 },
  ])
  assert.deepEqual(modelReadings(detail(undefined)), [])
  assert.deepEqual(modelReadings({ predictions: [] }), [])
  assert.deepEqual(modelReadings(null), [])
  // Offered to a reviewer: not the plate shown (a corrected one included), from 2%, at most 4.
  assert.deepEqual(alternativeReadings(detail(readings), 'BAK9480'), [{ text: 'BAK5495', probability: 0.3 }])
  assert.deepEqual(alternativeReadings(detail(readings), 'BAK5495'), [])
  const many = [{ text: 'AAA1111', probability: 0.3 }, ...'23456'.split('').map((d) => ({ text: `AAA111${d}`, probability: 0.1 }))]
  assert.equal(alternativeReadings(detail(many), 'AAA1111').length, 4)
  assert.equal(percent(0.345), '35%')
})

test('changed characters line up only for plates of equal length', () => {
  assert.deepEqual(changedCharacters('BAK5495', 'BAK5498'), [{ index: 6, from: '5', to: '8' }])
  assert.deepEqual(changedCharacters('HBC1234', 'MBC1284'), [
    { index: 0, from: 'H', to: 'M' },
    { index: 5, from: '3', to: '8' },
  ])
  assert.deepEqual(changedCharacters('BAK549', 'BAK5495'), [])
  assert.deepEqual(changedCharacters('', 'BAK5495'), [])
})

test('approximate matches say why they matched; the searched plate itself says nothing', () => {
  const item = (plate, matchReason, matchDistance, matchProbability = null) => ({ plate, matchReason, matchDistance, matchProbability })
  assert.equal(matchLabel(item('BAK5495', 'same', 0), 'bak-5495'), null)
  assert.deepEqual(matchLabel(item('BAK5E95', 'same', 1), 'BAK5495'), {
    text: 'biển cũ ↔ Mercosul',
    title: 'Cùng một xe: biển cũ và biển Mercosul đã đổi',
    tone: 'neutral',
  })
  const maybe = matchLabel(item('BAK9480', 'alternative', 3, 0.3), 'BAK5495')
  assert.equal(maybe.text, 'model phân vân 30%')
  assert.equal(maybe.title, 'Máy đọc ra BAK9480, nhưng model cũng cân nhắc BAK5495 (30%)')
  assert.equal(maybe.tone, 'info')
  assert.equal(matchLabel(item('BAK5498', 'confusable', 1), 'BAK5495').text, 'lệch 1: 5→8 (hay nhầm)')
  assert.equal(matchLabel(item('BAK5497', 'near', 1), 'BAK5495').text, 'lệch 1: 5→7')
  assert.equal(matchLabel(item('BAK549', 'near', 1), 'BAK5495').text, 'lệch 1')
  // Before match reasons existed: the distance alone.
  assert.equal(matchLabel(item('BAK5497', null, 1), 'BAK5495').text, 'lệch 1: 5→7')
})

test('a journey point reached through a model alternative says so', () => {
  assert.equal(matchText('BAK5495', 'BAK9480', 3, 'alternative', 0.3), 'model phân vân (30%)')
  assert.equal(matchText('BAK5495', 'BAK5495', null, null, null), '')
  assert.equal(matchText('BAK5495', 'BAK5497', 1, 'near', null), 'khác 1 ký tự')
})

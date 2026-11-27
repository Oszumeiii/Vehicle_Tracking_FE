import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changeText, changedPlaces, changesBadge, changesText, kindsText, matchOfRead, prepareSummary, similarTiers } from '../src/lib/similar.js'

const change = (index, from, to, kinds) => ({ index, from, to, kinds })

test('changed characters read as Vietnamese, with why they are confused', () => {
  assert.equal(kindsText(['shape', 'ocr']), 'giống hình, model hay nhầm')
  assert.equal(changeText(change(4, 'I', '1', ['shape'])), 'I→1 (giống hình)')
  assert.equal(changeText(change(5, '6', '8', ['ocr'])), '6→8 (model hay nhầm)')
  assert.equal(changeText(change(4, '2', 'C', ['mercosul'])), 'biển cũ ↔ Mercosul')
  assert.equal(changesText([change(1, 'B', '8', ['shape']), change(4, 'I', '1', ['shape'])]), 'B→8 (giống hình), I→1 (giống hình)')
  assert.equal(changesBadge([change(1, 'B', '8', ['shape']), change(4, 'I', '1', ['shape'])]), '≈ B→8, I→1')
  assert.equal(changesBadge([change(4, '2', 'C', ['mercosul'])]), 'cùng xe (Mercosul)')
  assert.equal(changesBadge([]), '')
  assert.deepEqual([...changedPlaces([change(1, 'B', '8', ['shape']), change(4, 'I', '1', ['shape'])])], [1, 4])
})

test('the other plates split into the same vehicle, one changed character and more', () => {
  const tiers = similarTiers([{ plate: 'A', changed: 0 }, { plate: 'B', changed: 1 }, { plate: 'C', changed: 2 }, { plate: 'D', changed: 1 }])
  assert.deepEqual(tiers.same.map((item) => item.plate), ['A'])
  assert.deepEqual(tiers.one.map((item) => item.plate), ['B', 'D'])
  assert.deepEqual(tiers.more.map((item) => item.plate), ['C'])
})

test('reads arriving live are matched against the spellings looked up', () => {
  const summary = prepareSummary({
    plate: 'GKD4J31',
    spellings: ['GKD4J31', 'GKD4931', 'GKD4J81', 'CKD4J81'],
    pairs: [{ pair: '38', kinds: ['shape'] }, { pair: 'CG', kinds: ['shape'] }],
  })
  assert.deepEqual(matchOfRead('gkd-4j31', summary), { changes: [] })
  assert.deepEqual(matchOfRead('GKD4J81', summary), { changes: [change(5, '3', '8', ['shape'])] })
  assert.deepEqual(matchOfRead('GKD4931', summary), { changes: [change(4, 'J', '9', ['mercosul'])] })
  assert.deepEqual(matchOfRead('CKD4J81', summary).changes.map((c) => `${c.from}>${c.to}`), ['G>C', '3>8'])
  assert.equal(matchOfRead('GKD4J3X', summary), null)
  assert.equal(matchOfRead('', summary), null)
  assert.equal(matchOfRead('GKD4J31', null), null)
})

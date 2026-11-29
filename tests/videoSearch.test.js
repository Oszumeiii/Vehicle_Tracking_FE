import assert from 'node:assert/strict'
import { test } from 'node:test'
import { firstChoice, foundMessage, isSearchable, loadAllPages, matchFor, nextToAutoplay, rankSegments, withLookalike } from '../src/lib/videoSearch.js'
import { prepareSummary } from '../src/lib/similar.js'

const OPEN_JOB = 'job-open'
const OTHER_JOB = 'job-other'
const segment = (id, plate, startSeconds, query, reviewStatus = 'pending') => ({
  id, rawId: id, plate, startSeconds, searchable: isSearchable(reviewStatus), ...matchFor(query, plate, isSearchable(reviewStatus)),
})
const ranked = (query, plates) => rankSegments(plates.map((plate, index) => segment(`s${index}`, plate, index * 10, query)))

// GET /recognition-jobs/:id/results caps a page at 200 (src/common/http.ts in the backend).
function pagedJob(count, plateAt) {
  const items = Array.from({ length: count }, (_, index) => ({ id: `r${index}`, effective_text: plateAt(index), start_seconds: index * 10 }))
  const offsets = []
  const fetchPage = async ({ limit, offset }) => {
    offsets.push(offset)
    return { total: items.length, limit, offset, items: items.slice(offset, offset + Math.min(limit, 200)) }
  }
  return { items, offsets, fetchPage }
}

test('a job with 500 results is loaded completely, page by page (R01)', async () => {
  const job = pagedJob(500, (index) => (index === 499 ? 'RDZ1J21' : 'ABC1234'))
  const { items, total, complete } = await loadAllPages(job.fetchPage)
  assert.equal(items.length, 500)
  assert.equal(total, 500)
  assert.equal(complete, true)
  assert.deepEqual(job.offsets, [0, 200, 400])
})

test('a plate on the last page of the open video is found there, not in another video (R01)', async () => {
  const job = pagedJob(500, (index) => (index === 499 ? 'RDZ1J21' : 'ABC1234'))
  const { items } = await loadAllPages(job.fetchPage)
  const list = rankSegments(items.map((item) => segment(item.id, item.effective_text, item.start_seconds, 'RDZ1J21')))
  const choice = firstChoice({ query: 'RDZ1J21', ranked: list, jobId: OPEN_JOB, uploads: [{ id: 'x', job_id: OTHER_JOB, effective_text: 'RDZ1J21' }] })
  assert.equal(choice.kind, 'exact')
  assert.equal(choice.segment.rawId, 'r499')
  assert.equal(choice.segment.startSeconds, 4990)
})

test('a list that shrinks while loading stops and says it is incomplete', async () => {
  const fetchPage = async ({ offset }) => (offset === 0
    ? { total: 500, items: Array.from({ length: 200 }, (_, index) => ({ id: index })) }
    : { total: 500, items: [] })
  const { items, total, complete } = await loadAllPages(fetchPage)
  assert.equal(items.length, 200)
  assert.equal(total, 500)
  assert.equal(complete, false)
})

test('an empty job is complete', async () => {
  const result = await loadAllPages(async () => ({ total: 0, items: [] }))
  assert.deepEqual(result, { items: [], total: 0, complete: true })
})

test('rejected or unreadable results never match, whatever the OCR read', () => {
  assert.deepEqual(matchFor('TOB9E23', 'TOB9E23'), { similarity: 100, match: 'exact' })
  assert.equal(matchFor('TOB9E23', 'TQB9E23').match, 'near')
  assert.equal(matchFor('TOB9E23', 'IUZ7604').match, null)
  assert.equal(matchFor('', 'TOB9E23').match, null)
  for (const status of ['rejected', 'unreadable']) {
    assert.equal(isSearchable(status), false)
    assert.deepEqual(matchFor('TOB9E23', 'TOB9E23', isSearchable(status)), { similarity: 0, match: null })
  }
  for (const status of ['pending', 'confirmed', 'corrected', undefined]) assert.equal(isSearchable(status), true)
})

test('search order: exact here, exact elsewhere, near here, containing elsewhere', () => {
  const exactElsewhere = { id: 'e', job_id: OTHER_JOB, effective_text: 'TOB9E23' }
  const containsElsewhere = { id: 'c', job_id: OTHER_JOB, effective_text: 'TOB9E234' }
  const here = { id: 'h', job_id: OPEN_JOB, effective_text: 'TOB9E23' }

  // The open video has it exactly: stay, even though another video has it too.
  assert.equal(firstChoice({ query: 'TOB9E23', ranked: ranked('TOB9E23', ['ABC1234', 'TOB9E23']), jobId: OPEN_JOB, uploads: [exactElsewhere] }).segment.plate, 'TOB9E23')
  // Only a near match here: an exact match in another video is better.
  assert.equal(firstChoice({ query: 'TOB9E23', ranked: ranked('TOB9E23', ['TQB9E23']), jobId: OPEN_JOB, uploads: [containsElsewhere, exactElsewhere] }).item, exactElsewhere)
  // A near match here beats a longer plate that merely contains the query elsewhere.
  const near = firstChoice({ query: 'TOB9E23', ranked: ranked('TOB9E23', ['TQB9E23']), jobId: OPEN_JOB, uploads: [containsElsewhere] })
  assert.deepEqual([near.kind, near.segment.plate], ['near', 'TQB9E23'])
  // Nothing here: the containing plate elsewhere.
  assert.deepEqual(firstChoice({ query: 'TOB9E23', ranked: ranked('TOB9E23', ['IUZ7604']), jobId: OPEN_JOB, uploads: [containsElsewhere] }), { item: containsElsewhere, kind: 'contains' })
  // Results of the open video in the uploads search are not "another video".
  assert.equal(firstChoice({ query: 'TOB9E23', ranked: [], jobId: OPEN_JOB, uploads: [here] }), null)
  // A failed uploads search (null) still lets a near match here win.
  assert.equal(firstChoice({ query: 'TOB9E23', ranked: ranked('TOB9E23', ['TQB9E23']), jobId: OPEN_JOB, uploads: null }).kind, 'near')
})

test('another reading of the plate (a character the models confuse) is found in the open video only', () => {
  const summary = prepareSummary({
    plate: 'HIL3B15',
    variants: [{ plate: 'MIL3B15', source: 'lookalike', changes: [{ index: 0, from: 'H', to: 'M', rank: 3, mercosul: false }] }],
  })
  const marked = (plates, status) => rankSegments(plates.map((plate, index) => withLookalike(segment(`s${index}`, plate, index * 10, 'HIL3B15', status), summary)))
  // Exact (the old/Mercosul plate counts), then the reading, then near ones, then the rest.
  assert.deepEqual(marked(['ABC1234', 'HIL3B16', 'MIL3B15', 'HIL3115']).map((s) => [s.plate, s.match]), [
    ['HIL3115', 'exact'],
    ['MIL3B15', 'lookalike'],
    ['HIL3B16', 'near'],
    ['ABC1234', null],
  ])
  assert.deepEqual(marked(['MIL3B15'])[0].changes.map((c) => `${c.from}>${c.to}`), ['H>M'])
  // No exact match here: the reading here comes before an exact match in another video.
  const choice = firstChoice({ query: 'HIL3B15', ranked: marked(['ABC1234', 'MIL3B15']), jobId: OPEN_JOB, uploads: [{ id: 'e', job_id: OTHER_JOB, effective_text: 'HIL3B15' }] })
  assert.deepEqual([choice.kind, choice.segment.plate], ['lookalike', 'MIL3B15'])
  // Thrown-out results never match; without the readings nothing changes.
  assert.equal(marked(['MIL3B15'], 'rejected')[0].match, null)
  assert.equal(withLookalike(segment('n', 'MIL3B15', 0, 'HIL3B15'), null).match, 'near')
})

test('a plate opened by a search or a link is not followed by another plate (R02)', () => {
  const list = ranked('CUH7A74', ['CUH7A74', 'IUZ7604', 'TPM2E86'])
  const after = (options) => nextToAutoplay({ shown: list, activeId: list[0].id, autoplayNext: true, ...options })
  // Found by a search: pause at the end of it.
  assert.equal(after({ browsing: false, query: 'CUH7A74' }), null)
  // Going through a searched list: on to another match only, never to an unrelated plate.
  assert.equal(after({ browsing: true, query: 'CUH7A74' }), null)
  const twice = ranked('CUH7A74', ['CUH7A74', 'CUH7A74', 'IUZ7604'])
  assert.equal(nextToAutoplay({ shown: twice, activeId: twice[0].id, autoplayNext: true, browsing: true, query: 'CUH7A74' }), twice[1])
  // Browsing a video without a search: the next appearance, as before.
  const plain = ranked('', ['CUH7A74', 'IUZ7604'])
  assert.equal(nextToAutoplay({ shown: plain, activeId: plain[0].id, autoplayNext: true, browsing: true, query: '' }), plain[1])
  assert.equal(nextToAutoplay({ shown: plain, activeId: plain[1].id, autoplayNext: true, browsing: true, query: '' }), null)
  // The setting is off.
  assert.equal(nextToAutoplay({ shown: plain, activeId: plain[0].id, autoplayNext: false, browsing: true, query: '' }), null)
})

test('the toast says whether the match is exact, containing, another reading or near', () => {
  assert.equal(foundMessage({ query: 'CUH7A74', kind: 'exact', plate: 'CUH7A74', seconds: 71.5 }), 'Tìm thấy CUH7A74 lúc 01:11.5 (khớp chính xác).')
  assert.equal(foundMessage({ query: 'CUH7A74', kind: 'exact', plate: 'CUH7A74', seconds: 5, count: 3 }), 'Tìm thấy CUH7A74 lúc 00:05.0 (khớp chính xác, 3 lượt).')
  assert.equal(foundMessage({ query: 'RDZ1J21', kind: 'exact', plate: 'RDZ1J21', seconds: 2584, mediaName: 'cam.mp4' }), 'Tìm thấy RDZ1J21 trong "cam.mp4" lúc 43:04.0 (khớp chính xác).')
  assert.equal(foundMessage({ query: '9E23', kind: 'contains', plate: 'TOB9E23', seconds: 1 }), 'Tìm thấy TOB9E23 (có chứa 9E23) lúc 00:01.0.')
  assert.equal(foundMessage({ query: 'HIL3B15', kind: 'lookalike', plate: 'MIL3B15', seconds: 1, changes: 'H→M' }),
    'Không có biển khớp chính xác với HIL3B15. Gần giống (ký tự model hay nhầm): MIL3B15 (H→M) lúc 00:01.0.')
  assert.equal(foundMessage({ query: 'TOB9E23', kind: 'near', plate: 'TQB9E23', seconds: 1 }), 'Không có biển khớp chính xác với TOB9E23. Gần đúng nhất: TQB9E23 lúc 00:01.0.')
})

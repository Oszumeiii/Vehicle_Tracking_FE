import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LEGACY_REDIRECTS, MANAGE_ITEMS, NAV_ITEMS, legacyTarget } from '../src/app/routes.js'
import { readResultFilters, writeResultFilters } from '../src/lib/resultFilters.js'

test('the menu has five entries and admin sections are marked', () => {
  assert.deepEqual(NAV_ITEMS.map((item) => item.to), ['/search', '/live', '/results', '/journey', '/manage'])
  assert.deepEqual(MANAGE_ITEMS.filter((item) => item.adminOnly).map((item) => item.value), ['users', 'audit'])
})

test('old links land on the merged screens and keep their query', () => {
  assert.equal(legacyTarget(LEGACY_REDIRECTS['/vehicles'], '?plate=ABC1D23'), '/results?view=plates&plate=ABC1D23')
  assert.equal(legacyTarget(LEGACY_REDIRECTS['/evaluation']), '/manage/labeling')
  assert.equal(legacyTarget(LEGACY_REDIRECTS['/settings'], ''), '/manage/settings')
})

test('result filters round-trip through the URL and ignore junk', () => {
  const filters = readResultFilters(new URLSearchParams('plate=abc1d23&match=fuzzy&status=pending&origin=live&view=plates&page=3'))
  assert.deepEqual(filters, { search: 'ABC1D23', match: 'fuzzy', status: 'pending', origin: 'live', view: 'plates', queue: false, page: 3 })
  assert.equal(writeResultFilters(filters).toString(), 'plate=ABC1D23&match=fuzzy&status=pending&origin=live&view=plates&page=3')
  const junk = readResultFilters(new URLSearchParams('match=regex&status=x&origin=mars&page=-2'))
  assert.deepEqual(junk, { search: '', match: 'contains', status: 'all', origin: 'all', view: 'reads', queue: false, page: 1 })
  // The match mode only matters with a plate, and defaults are left out.
  assert.equal(writeResultFilters({ ...junk, match: 'fuzzy' }).toString(), '')
})

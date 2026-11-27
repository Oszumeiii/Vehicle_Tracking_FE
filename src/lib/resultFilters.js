/** Results screen filters <-> URL query. Unknown or default values are dropped so links stay short. */

export const STATUSES = ['all', 'pending', 'confirmed', 'corrected', 'unreadable', 'rejected']
const MATCHES = ['contains', 'exact', 'fuzzy', 'similar']
const ORIGINS = ['all', 'upload', 'live']
const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback)

export function readResultFilters(params) {
  const page = Number(params.get('page') || 1)
  return {
    search: (params.get('plate') || '').toUpperCase(),
    match: pick(params.get('match'), MATCHES, 'contains'),
    status: pick(params.get('status'), STATUSES, 'all'),
    origin: pick(params.get('origin'), ORIGINS, 'all'),
    view: params.get('view') === 'plates' ? 'plates' : 'reads',
    // Quick review of low-confidence live reads (overrides status, origin and grouping).
    queue: params.get('queue') === '1',
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  }
}

export function writeResultFilters(filters) {
  const params = new URLSearchParams()
  if (filters.search) params.set('plate', filters.search)
  if (filters.search && filters.match !== 'contains') params.set('match', filters.match)
  if (filters.status !== 'all') params.set('status', filters.status)
  if (filters.origin !== 'all') params.set('origin', filters.origin)
  if (filters.view === 'plates') params.set('view', 'plates')
  if (filters.queue) params.set('queue', '1')
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

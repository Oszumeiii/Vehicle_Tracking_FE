import { request } from './client.js'

/** Audit log page (administrators): newest first. action is exact ("auth.login") or a prefix ("auth."). */
export function listAuditLogs({ userId, action, from, to, limit = 50, offset = 0 } = {}) {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  if (userId) query.set('user_id', userId)
  if (action) query.set('action', action)
  if (from) query.set('from', new Date(from).toISOString())
  if (to) query.set('to', new Date(to).toISOString())
  return request(`/api/v2/audit-logs?${query}`)
}

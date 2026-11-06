// Signed, short-lived token for <img>/<video> URLs (POST /auth/asset-token), so the bearer token
// never appears in a URL. Kept in memory only, for the session it was issued to; refreshed when
// less than half of its life is left, so URLs already on the page stay valid a good while.

let entry = null // { token, expiresAt, issuedAt, session }

export function clearAssetToken() {
  entry = null
}

/** The current asset token for this session, or null when there is none or it has expired. */
export function currentAssetToken(session, now = Date.now()) {
  if (!entry || !session || entry.session !== session || now >= entry.expiresAt - 30000) return null
  return entry.token
}

/** A new token is due when there is none for this session or half of its life has gone. */
export function assetTokenDue(session, now = Date.now()) {
  if (!currentAssetToken(session, now)) return true
  return now >= entry.issuedAt + (entry.expiresAt - entry.issuedAt) / 2
}

let pending = null

/**
 * Makes sure a valid asset token exists for `session` (the bearer token). `fetchToken(session)`
 * returns `{ asset_token, expires_at }`. Concurrent calls share one request.
 */
export async function ensureAssetToken(session, fetchToken, now = Date.now) {
  if (!session || !assetTokenDue(session, now())) return currentAssetToken(session, now())
  if (!pending) {
    pending = (async () => {
      const issuedAt = now()
      const data = await fetchToken(session)
      const expiresAt = new Date(data.expires_at).getTime()
      if (!data.asset_token || !Number.isFinite(expiresAt)) throw new Error('Invalid asset token response.')
      entry = { token: data.asset_token, expiresAt, issuedAt, session }
      return data.asset_token
    })().finally(() => {
      pending = null
    })
  }
  return pending
}

/** Adds the asset token to a URL (or leaves it as is when there is none). */
export function withAssetToken(url, token) {
  if (!token) return url
  return `${url}${url.includes('?') ? '&' : '?'}asset_token=${encodeURIComponent(token)}`
}

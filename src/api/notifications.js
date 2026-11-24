import { request } from './client.js'

// Where watchlist alerts go besides the live page: Telegram chats and (admins) webhooks.

/** { items, telegram: { configured }, webhook: { allowed } } */
export const listChannels = () => request('/api/v2/notification-channels')

/** { url, bot_username, expires_at }: open url and press Start in Telegram. */
export const linkTelegram = () => request('/api/v2/notification-channels/telegram/link', { method: 'POST' })

/** The new webhook with its signing secret (shown only once). */
export const addWebhook = ({ target, label, min_priority }) =>
  request('/api/v2/notification-channels', {
    method: 'POST',
    body: { kind: 'webhook', target, ...(label ? { label } : {}), ...(min_priority ? { min_priority } : {}) },
  })

export const updateChannel = (id, changes) => request(`/api/v2/notification-channels/${id}`, { method: 'PATCH', body: changes })

export const removeChannel = (id) => request(`/api/v2/notification-channels/${id}`, { method: 'DELETE' })

/** { ok, error, delivery_id } */
export const testChannel = (id) => request(`/api/v2/notification-channels/${id}/test`, { method: 'POST' })

export const listDeliveries = async (limit = 10) => (await request(`/api/v2/notification-channels/deliveries?limit=${limit}`)).items

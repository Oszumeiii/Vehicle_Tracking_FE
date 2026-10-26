const env = import.meta.env || {}
export const API_BASE_URL = (env.VITE_API_URL || `${(env.VITE_API_BASE_URL || '').replace(/\/$/, '')}/api/v2`).replace(/\/$/, '')
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v[12]\/?$/, '')

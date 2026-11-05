/** Main navigation: five entries, one per task. */
export const NAV_ITEMS = [
  { to: '/search', label: 'Tra cứu video', icon: 'video_search' },
  { to: '/live', label: 'Camera live', icon: 'videocam' },
  { to: '/results', label: 'Kết quả', icon: 'fact_check' },
  { to: '/journey', label: 'Hành trình', icon: 'route' },
  { to: '/manage', label: 'Quản lý', icon: 'settings' },
]

/** Sections of "Quản lý"; `adminOnly` entries are hidden from, and redirected for, other users. */
export const MANAGE_ITEMS = [
  { value: 'labeling', label: 'Gán nhãn', icon: 'label' },
  { value: 'media', label: 'Video & tác vụ', icon: 'video_library' },
  { value: 'users', label: 'Tài khoản', icon: 'group', adminOnly: true },
  { value: 'audit', label: 'Nhật ký', icon: 'receipt_long', adminOnly: true },
  { value: 'settings', label: 'Cài đặt', icon: 'settings' },
]

/** Older pages still navigate by tab id; this maps those ids to routes. */
export const TAB_ROUTES = {
  dashboard: '/search',
  live: '/live',
  labeling: '/manage/labeling',
  vehicles: '/results?view=plates',
  journey: '/journey',
  reports: '/results',
  settings: '/manage/settings',
}

/** Paths that existed before the menu was merged, kept so saved links still open. */
export const LEGACY_REDIRECTS = {
  '/vehicles': '/results?view=plates',
  '/evaluation': '/manage/labeling',
  '/settings': '/manage/settings',
}

/** Where an old path goes: the new route with the old query string merged into its own. */
export function legacyTarget(to, search = '') {
  const [path, query = ''] = to.split('?')
  const params = new URLSearchParams(query)
  new URLSearchParams(search).forEach((value, key) => params.set(key, value))
  const merged = params.toString()
  return `${path}${merged ? `?${merged}` : ''}`
}

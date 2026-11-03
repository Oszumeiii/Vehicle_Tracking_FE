/** Sidebar entries; `adminOnly` hides an entry from non-admins (the route is also guarded). */
export const NAV_ITEMS = [
  { to: '/search', label: 'Tra cứu video', icon: 'video_search' },
  { to: '/live', label: 'Camera live', icon: 'videocam' },
  { to: '/results', label: 'Kết quả & duyệt', icon: 'fact_check' },
  { to: '/vehicles', label: 'Phương tiện', icon: 'directions_car' },
  { to: '/journey', label: 'Truy vết hành trình', icon: 'route' },
  { to: '/evaluation', label: 'Gán nhãn', icon: 'label' },
  { to: '/settings', label: 'Cài đặt', icon: 'settings' },
]

/** FinalV1 pages still navigate by tab id; this maps those ids to routes. */
export const TAB_ROUTES = {
  dashboard: '/search',
  live: '/live',
  labeling: '/evaluation',
  vehicles: '/vehicles',
  journey: '/journey',
  reports: '/results',
  settings: '/settings',
}

export const SETTINGS_STORAGE_KEY = 'vais_alpr_system_settings'
export const DEFAULT_DISPLAY_SETTINGS = { topK: '5', autoplayNext: true }

export function readDisplaySettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY))
    return {
      topK: ['3', '5', '10'].includes(saved?.topK) ? saved.topK : '5',
      autoplayNext: typeof saved?.autoplayNext === 'boolean' ? saved.autoplayNext : true,
    }
  } catch { return { ...DEFAULT_DISPLAY_SETTINGS } }
}

/** Saves to this browser only; returns false when storage is blocked. */
export function saveDisplaySettings(settings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ ...readDisplaySettings(), ...settings, updatedAt: new Date().toISOString() }))
    return true
  } catch { return false }
}

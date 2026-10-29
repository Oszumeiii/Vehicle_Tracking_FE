import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { TAB_ROUTES } from './routes.js'

/** Adapter for FinalV1 `onTabChange(tab, sessionData)`: navigates, passing sessionData as route state. */
export function useTabNavigate() {
  const navigate = useNavigate()
  return useCallback(
    (tab, sessionData = null) => {
      const path = TAB_ROUTES[tab] || tab
      navigate(path, sessionData ? { state: { videoSession: { ...sessionData, _sessionId: Date.now() } } } : undefined)
    },
    [navigate],
  )
}

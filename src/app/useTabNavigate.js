import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { TAB_ROUTES } from './routes.js'

/** `go(tab, sessionData)`: navigates by tab id or path, passing sessionData as route state for /search. */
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

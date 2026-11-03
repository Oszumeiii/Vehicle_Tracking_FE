import { lazy } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'
import { LoginPage } from '../pages/LoginPage'

const LiveTrackingPage = lazy(() => import('../pages/LiveTrackingPage'))
export const ReportsPage = lazy(() => import('../pages/ReportsPage'))
export const SettingsPage = lazy(() => import('../pages/SettingsPage'))
export const VehiclesPage = lazy(() => import('../pages/VehiclesPage'))
export const JourneyPage = lazy(() => import('../pages/JourneyPage'))
export const LiveToolsPage = lazy(() => import('../pages/LiveToolsPage').then((module) => ({ default: module.LiveToolsPage })))

export function LoginRoute() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const requestedLocation = useLocation().state?.from
  const from = requestedLocation ? `${requestedLocation.pathname}${requestedLocation.search || ''}${requestedLocation.hash || ''}` : '/search'
  if (isAuthenticated) return <Navigate to={from} replace />
  return <LoginPage onLoginSuccess={() => navigate(from, { replace: true })} />
}

/** Open a stored result using the video session supplied by the results page. */
export function SearchRoute() {
  const location = useLocation()
  return <LiveTrackingPage initialSession={location.state?.videoSession || null} />
}

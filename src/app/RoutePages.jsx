import { lazy, useCallback } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'
import { LoginPage } from '../pages/LoginPage'
import { legacyTarget } from './routes'

const SearchPage = lazy(() => import('../pages/SearchPage'))
export const ResultsPage = lazy(() => import('../pages/ResultsPage'))
export const JourneyPage = lazy(() => import('../pages/JourneyPage'))
export const LivePage = lazy(() => import('../pages/LivePage'))
export const ManagePage = lazy(() => import('../pages/ManagePage'))
export const LabelingSection = lazy(() => import('../features/manage/LabelingSection'))
export const MediaSection = lazy(() => import('../features/manage/MediaSection'))
export const UsersSection = lazy(() => import('../features/manage/UsersSection'))
export const AuditSection = lazy(() => import('../features/manage/AuditSection'))
export const SettingsSection = lazy(() => import('../features/manage/SettingsSection'))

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
  const navigate = useNavigate()
  const jobId = new URLSearchParams(location.search).get('job')
  const consumed = useCallback(() => navigate(location.pathname, { replace: true, state: null }), [navigate, location.pathname])
  const selected = useCallback((id) => navigate(`/search?job=${encodeURIComponent(id)}`, { replace: true, state: null }), [navigate])
  return <SearchPage initialSession={location.state?.videoSession || (jobId ? { jobId } : null)} onSessionConsumed={consumed} onJobSelected={selected} />
}

/** Old paths keep working; query strings on them are carried over. */
export function LegacyRedirect({ to }) {
  const { search } = useLocation()
  return <Navigate to={legacyTarget(to, search)} replace />
}

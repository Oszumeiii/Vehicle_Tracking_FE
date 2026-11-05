import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'

export function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

export function RequireAdmin({ fallback = '/manage' }) {
  const { user } = useAuth()
  if (user?.role !== 'admin') return <Navigate to={fallback} replace />
  return <Outlet />
}

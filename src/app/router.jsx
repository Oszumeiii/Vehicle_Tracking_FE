import { Navigate, createBrowserRouter, useLocation, useNavigate } from 'react-router-dom'
import { AppShell } from './AppShell'
import { RequireAuth } from './guards'
import { useAuth } from '../features/auth/hooks/useAuth'
import { LoginPage } from '../pages/LoginPage'
import { LiveTrackingPage } from '../pages/LiveTrackingPage'
import { ReportsPage } from '../pages/ReportsPage'
import { SettingsPage } from '../pages/SettingsPage'
import { VehiclesPage } from '../pages/VehiclesPage'
import { LiveToolsPage } from '../pages/LiveToolsPage'

function LoginRoute() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const from = useLocation().state?.from?.pathname || '/search'
  if (isAuthenticated) return <Navigate to={from} replace />
  return <LoginPage onLoginSuccess={() => navigate(from, { replace: true })} />
}

/** Video search; other pages open a stored result here by passing `videoSession` as route state. */
function SearchRoute() {
  const location = useLocation()
  return <LiveTrackingPage initialSession={location.state?.videoSession || null} />
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginRoute /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/search" replace /> },
          { path: 'search', element: <SearchRoute /> },
          { path: 'live', element: <LiveToolsPage key="live" mode="live" /> },
          { path: 'evaluation', element: <LiveToolsPage key="labeling" mode="labeling" /> },
          { path: 'results', element: <ReportsPage /> },
          { path: 'vehicles', element: <VehiclesPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: '*', element: <Navigate to="/search" replace /> },
        ],
      },
    ],
  },
])

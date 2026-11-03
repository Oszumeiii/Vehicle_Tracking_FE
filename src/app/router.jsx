import { Navigate, createBrowserRouter } from 'react-router-dom'
import { AppShell } from './AppShell'
import { RequireAuth } from './guards'
import { LoginRoute, SearchRoute, ReportsPage, SettingsPage, VehiclesPage, JourneyPage, LiveToolsPage } from './RoutePages'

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
          { path: 'journey', element: <JourneyPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: '*', element: <Navigate to="/search" replace /> },
        ],
      },
    ],
  },
])

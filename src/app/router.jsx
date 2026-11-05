import { Navigate, createBrowserRouter } from 'react-router-dom'
import { AppShell } from './AppShell'
import { RequireAdmin, RequireAuth } from './guards'
import { LEGACY_REDIRECTS } from './routes'
import {
  AuditSection, JourneyPage, LabelingSection, LegacyRedirect, LivePage, LoginRoute, ManagePage, MediaSection,
  ResultsPage, SearchRoute, SettingsSection, UsersSection,
} from './RoutePages'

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
          { path: 'live', element: <LivePage /> },
          { path: 'results', element: <ResultsPage /> },
          { path: 'journey', element: <JourneyPage /> },
          {
            path: 'manage',
            element: <ManagePage />,
            children: [
              { index: true, element: <Navigate to="labeling" replace /> },
              { path: 'labeling', element: <LabelingSection /> },
              { path: 'media', element: <MediaSection /> },
              { path: 'settings', element: <SettingsSection /> },
              {
                element: <RequireAdmin />,
                children: [
                  { path: 'users', element: <UsersSection /> },
                  { path: 'audit', element: <AuditSection /> },
                ],
              },
              { path: '*', element: <Navigate to="/manage" replace /> },
            ],
          },
          ...Object.entries(LEGACY_REDIRECTS).map(([path, to]) => ({ path: path.slice(1), element: <LegacyRedirect to={to} /> })),
          { path: '*', element: <Navigate to="/search" replace /> },
        ],
      },
    ],
  },
])

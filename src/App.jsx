import React, { useState } from 'react'
import { AuthProvider } from './features/auth/context/AuthProvider'
import { useAuth } from './features/auth/hooks/useAuth'
import { LoginPage } from './pages/LoginPage'
import { LiveTrackingPage } from './pages/LiveTrackingPage'
import { ReportsPage } from './pages/ReportsPage'
import { SettingsPage } from './pages/SettingsPage'
import { VehiclesPage } from './pages/VehiclesPage'
import { LiveToolsPage } from './pages/LiveToolsPage'
import './App.css'

/**
 * Root Navigation & View Controller
 */
function MainContent() {
  const { isAuthenticated } = useAuth()
  const [currentTab, setCurrentTab] = useState('dashboard')
  const [videoSession, setVideoSession] = useState(null)

  const handleLoginSuccess = () => {
    setCurrentTab('dashboard')
  }

  const handleSwitchTab = (tab, sessionData = null) => {
    if (sessionData) {
      setVideoSession({
        ...sessionData,
        _sessionId: Date.now(),
      })
    }
    setCurrentTab(tab)
  }

  // If user is not authenticated, strictly show Login Page
  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />
  }

  return (
    <div className="relative min-h-screen">
      {currentTab === 'dashboard' && (
        <LiveTrackingPage
          onTabChange={handleSwitchTab}
          initialSession={videoSession}
          onSessionConsumed={() => setVideoSession(null)}
        />
      )}
      {currentTab === 'vehicles' && <VehiclesPage onTabChange={handleSwitchTab} />}
      {currentTab === 'reports' && <ReportsPage onTabChange={handleSwitchTab} />}
      {currentTab === 'settings' && <SettingsPage onTabChange={handleSwitchTab} />}
      {(currentTab === 'live' || currentTab === 'labeling') && (
        <LiveToolsPage key={currentTab} mode={currentTab} onTabChange={handleSwitchTab} />
      )}
    </div>
  )
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Unhandled React Error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-6 text-center font-mono">
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl max-w-lg shadow-2xl">
            <h2 className="text-lg font-bold text-red-400 mb-2">Đã xảy ra lỗi giao diện</h2>
            <p className="text-xs text-slate-300 mb-4">{this.state.error?.message || 'Lỗi không xác định.'}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null })
                window.location.reload()
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainContent />
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App

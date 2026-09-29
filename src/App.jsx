import React, { useState } from 'react'
import { AuthProvider } from './features/auth/context/AuthProvider'
import { useAuth } from './features/auth/hooks/useAuth'
import { LoginPage } from './pages/LoginPage'
import { LiveTrackingPage } from './pages/LiveTrackingPage'
import { ReportsPage } from './pages/ReportsPage'
import { SettingsPage } from './pages/SettingsPage'
import { MaterialIcon } from './components/common/MaterialIcon'

/**
 * Root Navigation & View Controller
 */
function MainContent() {
  const { isAuthenticated, login, logout } = useAuth()
  const [currentTab, setCurrentTab] = useState('settings') // default to the latest requested screen
  const [forceView, setForceView] = useState(null) // Allows direct testing of any page

  // If user chooses a forced view for testing
  const activeScreen = forceView || (isAuthenticated ? currentTab : 'login')

  const handleLoginSuccess = () => {
    setCurrentTab('dashboard')
    setForceView(null)
  }

  const handleSwitchTab = (tab) => {
    setCurrentTab(tab)
    setForceView(null)
  }

  return (
    <div className="relative min-h-screen">
      {/* Active Screen Rendering */}
      {activeScreen === 'login' && <LoginPage onLoginSuccess={handleLoginSuccess} />}
      {activeScreen === 'dashboard' && <LiveTrackingPage onTabChange={handleSwitchTab} />}
      {activeScreen === 'reports' && <ReportsPage onTabChange={handleSwitchTab} />}
      {activeScreen === 'settings' && <SettingsPage onTabChange={handleSwitchTab} />}

      {/* Dev / Enterprise Quick Environment View Switcher */}
      <aside 
        aria-label="Khung chuyển đổi màn hình demo"
        className="fixed bottom-3 right-3 z-50 bg-slate-900/90 backdrop-blur-md text-white px-3 py-1.5 rounded-full shadow-lg border border-slate-700/80 flex items-center gap-1.5 text-[11px] font-mono select-none"
      >
        <span className="text-slate-400 flex items-center gap-1 mr-1">
          <MaterialIcon name="swap_horiz" className="text-[14px] text-blue-400" />
          <span>MÀN HÌNH:</span>
        </span>

        <button
          type="button"
          onClick={() => {
            setForceView('login')
            if (isAuthenticated) logout()
          }}
          className={`px-2 py-0.5 rounded-full transition-colors ${
            activeScreen === 'login'
              ? 'bg-blue-600 text-white font-bold'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          1. Đăng nhập
        </button>

        <button
          type="button"
          onClick={() => {
            setForceView('dashboard')
            if (!isAuthenticated) {
              login({
                identifier: 'canbo.dieutra@giamdinh.gov.vn',
                password: 'TokenPassphrase#2025',
                rememberDevice: true,
              })
            }
          }}
          className={`px-2 py-0.5 rounded-full transition-colors ${
            activeScreen === 'dashboard'
              ? 'bg-blue-600 text-white font-bold'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          2. Bàn làm việc
        </button>

        <button
          type="button"
          onClick={() => {
            setForceView('reports')
            if (!isAuthenticated) {
              login({
                identifier: 'canbo.dieutra@giamdinh.gov.vn',
                password: 'TokenPassphrase#2025',
                rememberDevice: true,
              })
            }
          }}
          className={`px-2 py-0.5 rounded-full transition-colors ${
            activeScreen === 'reports'
              ? 'bg-blue-600 text-white font-bold'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          3. Lịch sử &amp; Báo cáo
        </button>

        <button
          type="button"
          onClick={() => {
            setForceView('settings')
            if (!isAuthenticated) {
              login({
                identifier: 'canbo.dieutra@giamdinh.gov.vn',
                password: 'TokenPassphrase#2025',
                rememberDevice: true,
              })
            }
          }}
          className={`px-2 py-0.5 rounded-full transition-colors ${
            activeScreen === 'settings'
              ? 'bg-blue-600 text-white font-bold'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          4. Cài đặt hệ thống
        </button>
      </aside>
    </div>
  )
}

export function App() {
  return (
    <AuthProvider>
      <MainContent />
    </AuthProvider>
  )
}

export default App

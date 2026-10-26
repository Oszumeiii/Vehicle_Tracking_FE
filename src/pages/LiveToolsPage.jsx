import { useState } from 'react'
import { TopNavBar } from '../components/layout/TopNavBar'
import { SideNavBar } from '../components/layout/SideNavBar'
import LiveWorkspace from '../components/LiveWorkspace.jsx'
import LabelingWorkspace from '../components/LabelingWorkspace.jsx'
import { useAuth } from '../features/auth/hooks/useAuth'

export function LiveToolsPage({ mode, onTabChange }) {
  const { user } = useAuth()
  const [plate, setPlate] = useState('')
  return (
    <div className="min-h-screen bg-background text-on-surface">
      <TopNavBar activeTab={mode} onTabChange={onTabChange} />
      <div className="flex pt-14 min-h-screen">
        <SideNavBar activeSection={mode} onSectionChange={onTabChange} />
        <main className="live-tools flex-1 min-w-0 p-4 md:p-6">
          <h1 className="text-xl font-semibold mb-4">{mode === 'live' ? 'Camera YouTube Live' : 'Gán nhãn độc lập'}</h1>
          {mode === 'live' ? (
            <>
              <label className="block mb-4">
                Biển số cần tìm
                <input className="ml-3 rounded border px-3 py-2" value={plate} onChange={(event) => setPlate(event.target.value)} placeholder="Nhập biển số" />
              </label>
              <LiveWorkspace licensePlate={plate} />
            </>
          ) : <LabelingWorkspace isAdmin={user?.role === 'admin'} />}
        </main>
      </div>
    </div>
  )
}

import { useState } from 'react'
import LiveWorkspace from '../components/LiveWorkspace.jsx'
import LabelingWorkspace from '../components/LabelingWorkspace.jsx'
import { useAuth } from '../features/auth/hooks/useAuth'

export function LiveToolsPage({ mode }) {
  const { user } = useAuth()
  const [plate, setPlate] = useState('')
  return (
    <div className="live-tools flex-1 min-h-0 overflow-y-auto p-4 md:p-6">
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
    </div>
  )
}

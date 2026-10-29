import { useState } from 'react'
import LiveWorkspace from '../components/LiveWorkspace.jsx'
import LabelingWorkspace from '../components/LabelingWorkspace.jsx'
import { useAuth } from '../features/auth/hooks/useAuth'

export function LiveToolsPage({ mode }) {
  const { user } = useAuth()
  const [plate, setPlate] = useState('')
  return (
    <div className="live-tools flex-1 min-h-0 overflow-y-auto p-4 md:p-6">
      <h1 className="text-xl font-semibold mb-2">{mode === 'live' ? 'Camera trực tiếp' : 'Gán nhãn độc lập'}</h1>
      <p className="text-sm text-secondary mb-5">{mode === 'live' ? 'Theo dõi camera YouTube, camera IP hoặc video mô phỏng.' : 'Đối chiếu ảnh biển số và gán nhãn để đánh giá kết quả nhận diện.'}</p>
      {mode === 'live' ? (
        <>
          <label className="flex flex-col gap-2 mb-4 max-w-md text-sm font-medium">
            Biển số cần tìm
            <input className="h-11 rounded-lg border border-slate-300 px-3 py-2 font-mono" value={plate} onChange={(event) => setPlate(event.target.value.toUpperCase())} placeholder="VD: 43A-123.45" autoComplete="off" spellCheck={false} />
          </label>
          <LiveWorkspace licensePlate={plate} />
        </>
      ) : <LabelingWorkspace isAdmin={user?.role === 'admin'} />}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { jobProgress } from '../../../lib/jobProgress'

export function ProcessingStatus({ job }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const info = jobProgress(job)
  const started = Date.parse(job?.started_at || job?.created_at)
  const seconds = Number.isFinite(started) ? Math.max(0, Math.floor((now - started) / 1000)) : null
  return (
    <div className="flex-1 min-h-[320px] bg-slate-950 flex flex-col items-center justify-center p-6 text-center text-white">
      <span className="w-12 h-12 mb-5 rounded-full border-4 border-blue-500/20 border-t-blue-400 motion-safe:animate-spin" aria-hidden="true" />
      <div role="status" aria-live="polite">
        <h3 className="text-lg font-semibold">{info.label}</h3>
        <p className="text-sm text-slate-300 mt-2 max-w-lg">{info.detail}</p>
      </div>
      <p className="text-sm text-slate-400 mt-4">Chưa có số liệu để tính phần trăm hoàn thành.</p>
      {seconds !== null && <p className="mt-3 text-sm">{job?.started_at ? 'Đã xử lý' : 'Đã chờ'}: {Math.floor(seconds / 60)} phút {seconds % 60} giây</p>}
      {job?._receivedAt && <p className="mt-2 text-xs text-slate-400">Cập nhật lần cuối: {new Date(job._receivedAt).toLocaleTimeString('vi-VN')}</p>}
      {job?._pollError && <p role="alert" className="mt-4 text-sm text-amber-300">Chưa lấy được trạng thái mới. Đang thử kết nối lại; trạng thái phía trên là lần cập nhật gần nhất.</p>}
    </div>
  )
}

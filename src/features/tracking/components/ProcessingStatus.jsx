import { useEffect, useState } from 'react'
import { jobProgress, jobSteps, stageDetail } from '../../../lib/jobProgress'

const MARK = { done: '✓', current: '•', failed: '✕', pending: '' }

export function ProcessingStatus({ job }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const info = jobProgress(job)
  const steps = jobSteps(job)
  const detail = stageDetail(job)
  const started = Date.parse(job?.started_at || job?.created_at)
  const seconds = Number.isFinite(started) ? Math.max(0, Math.floor((now - started) / 1000)) : null
  return (
    <div className="flex-1 min-h-[320px] bg-slate-950 flex flex-col items-center justify-center p-6 text-center text-white">
      <span className="w-12 h-12 mb-5 rounded-full border-4 border-blue-500/20 border-t-blue-400 motion-safe:animate-spin" aria-hidden="true" />
      <div role="status" aria-live="polite">
        <h3 className="text-lg font-semibold">{info.label}{detail?.percent != null && ` · ${detail.percent}%`}</h3>
        <p className="text-sm text-slate-300 mt-2 max-w-lg">{info.detail}</p>
      </div>
      <ol className="mt-5 flex flex-wrap justify-center gap-2 text-xs" aria-label="Các bước xử lý">
        {steps.map((step) => (
          <li
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 ${
              step.state === 'done' ? 'border-emerald-500/50 text-emerald-300'
                : step.state === 'current' ? 'border-blue-400 bg-blue-500/15 text-white'
                  : step.state === 'failed' ? 'border-red-400 text-red-300' : 'border-slate-700 text-slate-500'
            }`}
            key={step.key}
          >
            <span aria-hidden="true">{MARK[step.state]}</span>{step.label}
          </li>
        ))}
      </ol>
      {detail?.percent != null && (
        <div className="mt-4 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-slate-800" aria-hidden="true">
          <div className="h-full rounded-full bg-blue-400 transition-[width] duration-700" style={{ width: `${detail.percent}%` }} />
        </div>
      )}
      {detail ? (
        <div className="mt-3 space-y-1 text-sm text-slate-300 max-w-lg">
          {detail.lines.map((line) => <p key={line}>{line}</p>)}
        </div>
      ) : (
        job?.status === 'running' && <p className="text-sm text-slate-400 mt-4">Đang chờ số liệu từ worker…</p>
      )}
      {seconds !== null && <p className="mt-3 text-sm">{job?.started_at ? 'Đã xử lý' : 'Đã chờ'}: {Math.floor(seconds / 60)} phút {seconds % 60} giây</p>}
      {job?._receivedAt && <p className="mt-2 text-xs text-slate-400">Cập nhật lần cuối: {new Date(job._receivedAt).toLocaleTimeString('vi-VN')}</p>}
      {job?._pollError && <p role="alert" className="mt-4 text-sm text-amber-300">Chưa lấy được trạng thái mới. Đang thử kết nối lại; trạng thái phía trên là lần cập nhật gần nhất.</p>}
    </div>
  )
}

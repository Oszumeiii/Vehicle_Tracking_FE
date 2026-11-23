import { useEffect, useState } from 'react'
import { MaterialIcon } from '../../components/common/MaterialIcon'
import { jobProgress, jobSteps, stageDetail } from '../../lib/jobProgress'
import { formatClock, formatDuration } from '../../lib/format'
import { Spinner, cx } from '../../ui'

/** Progress of an upload + recognition job: current step, a bar when the worker reports one, elapsed time. */
export function ProcessingPanel({ job, uploading, fileName }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const info = uploading ? { label: 'Đang tải video lên', detail: 'Giữ trang này mở cho tới khi tải xong.' } : jobProgress(job)
  const steps = [{ key: 'upload', label: 'Tải lên', state: uploading ? 'current' : 'done' }, ...jobSteps(uploading ? { status: 'queued' } : job)]
  const detail = uploading ? null : stageDetail(job)
  const started = Date.parse(job?.started_at || job?.created_at)
  const elapsed = Number.isFinite(started) ? Math.max(0, (now - started) / 1000) : null

  return (
    <div className="flex min-h-[320px] flex-1 items-start justify-center bg-slate-50 p-6">
      <div className="my-auto w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6">
        <div role="status" aria-live="polite" className="flex items-start gap-3">
          {job?.status === 'failed' ? <MaterialIcon name="error" className="mt-0.5 text-red-600" /> : <Spinner className="mt-0.5 text-blue-600" />}
          <div className="min-w-0">
            <p className="text-lg font-semibold text-slate-900">{info.label}{detail?.percent != null && ` · ${detail.percent}%`}</p>
            <p className="mt-0.5 text-sm text-slate-500">{info.detail}</p>
            {fileName && <p className="mt-1 truncate text-sm text-slate-500" title={fileName}>{fileName}</p>}
          </div>
        </div>

        <ol aria-label="Các bước xử lý" className="mt-5 flex flex-col gap-2">
          {steps.map((step) => (
            <li key={step.key} className="flex items-center gap-2.5 text-base">
              <span
                className={cx(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                  step.state === 'done' && 'border-emerald-600 bg-emerald-600 text-white',
                  step.state === 'current' && 'border-blue-600 text-blue-600',
                  step.state === 'failed' && 'border-red-600 bg-red-600 text-white',
                  step.state === 'pending' && 'border-slate-300 text-transparent',
                )}
                aria-hidden="true"
              >
                {step.state === 'done' && <MaterialIcon name="check" className="text-[12px]" strokeWidth={2.5} />}
                {step.state === 'current' && <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />}
                {step.state === 'failed' && <MaterialIcon name="close" className="text-[12px]" strokeWidth={2.5} />}
              </span>
              <span className={step.state === 'pending' ? 'text-slate-400' : 'text-slate-800'}>{step.label}</span>
              <span className="sr-only">{{ done: 'xong', current: 'đang làm', failed: 'lỗi', pending: 'chưa làm' }[step.state]}</span>
            </li>
          ))}
        </ol>

        {detail?.percent != null && (
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div className="h-full rounded-full bg-blue-600 transition-[width] duration-700" style={{ width: `${detail.percent}%` }} />
          </div>
        )}
        {detail?.lines?.length > 0 && (
          <div className="mt-3 flex flex-col gap-1 text-sm text-slate-600">{detail.lines.map((line) => <p key={line}>{line}</p>)}</div>
        )}
        {job?.error_code && <p className="mt-3 text-sm text-red-700">Mã lỗi: {job.error_code}</p>}

        <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-sm text-slate-500">
          <span>{elapsed !== null ? `${job?.started_at ? 'Đã xử lý' : 'Đã chờ'} ${formatDuration(elapsed)}` : 'Đang khởi tạo'}</span>
          {job?._receivedAt && <span>Cập nhật lúc {formatClock(job._receivedAt)}</span>}
        </div>
        {job?._pollError && <p role="alert" className="mt-2 text-sm text-amber-700">Chưa lấy được trạng thái mới. Đang thử lại; số liệu trên là lần cập nhật gần nhất.</p>}
      </div>
    </div>
  )
}

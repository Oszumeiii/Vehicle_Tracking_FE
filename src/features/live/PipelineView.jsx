import { useState } from 'react'
import { pipelineSteps } from '../../lib/pipelineText.js'
import { formatClock, formatNumber } from '../../lib/format'
import { EmptyState, cx } from '../../ui'
import { TrackEvidence } from './LiveFeed'

function Breakdown({ items }) {
  const total = items.reduce((sum, [, count]) => sum + count, 0)
  if (!total) return null
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {items.map(([label, count]) => (
        <li key={label} className="grid grid-cols-[minmax(0,1fr)_4.5rem_3rem] items-center gap-2 text-slate-600">
          <span className="truncate" title={label}>{label}</span>
          <span className="h-1.5 rounded-full bg-slate-100"><span className="block h-full rounded-full bg-slate-400" style={{ width: `${Math.max(4, (100 * count) / total)}%` }} /></span>
          <span className="text-right font-mono tabular">{formatNumber(count)}</span>
        </li>
      ))}
    </ul>
  )
}

const ENTRY_TONE = { rejected: 'border-l-amber-400', readable: 'border-l-emerald-500' }

/**
 * What the worker does for this camera: each step of the live pipeline with its counters,
 * then one line per track as it is dropped or read.
 */
export function PipelineView({ session, traces, active }) {
  const [opened, setOpened] = useState(null)
  const steps = pipelineSteps(session)
  return (
    <div className="flex flex-col gap-6">
      {steps ? (
        <ol className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
          {steps.map((step, index) => (
            <li key={step.key} className="flex flex-col gap-2.5 rounded-lg border border-slate-200 bg-white p-3">
              <p className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-xs text-slate-700">{index + 1}</span>
                {step.title}
              </p>
              <p className="text-sm text-slate-500">{step.what}</p>
              <dl className="grid grid-cols-2 gap-2">
                {step.metrics.map(([label, value]) => (
                  <div key={label} className="rounded bg-slate-50 px-2 py-1.5">
                    <dt className="truncate text-xs text-slate-500" title={label}>{label}</dt>
                    <dd className="font-mono text-base text-slate-900 tabular">{value}</dd>
                  </div>
                ))}
              </dl>
              {step.breakdown && <Breakdown items={step.breakdown} />}
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState compact icon="status" title={active ? 'Đang chờ số liệu đầu tiên…' : 'Bật phiên để xem từng bước xử lý luồng camera.'} />
      )}

      <section>
        <h3 className="text-base font-semibold text-slate-900">Nhật ký từng xe</h3>
        <p className="mb-3 text-sm text-slate-500">Mỗi dòng là một xe vừa xử lý xong: bị bỏ vì thiếu ảnh tốt, hoặc đã đọc biển. Bấm dòng đã lưu để xem bằng chứng.</p>
        {traces.length ? (
          <ul className="flex max-h-[28rem] flex-col gap-1 overflow-y-auto">
            {traces.map((entry) => {
              const saved = Boolean(entry.resultId)
              const body = (
                <>
                  <time className="font-mono text-sm text-slate-500 tabular">{formatClock(entry.at)}</time>
                  <span className="truncate font-mono text-sm font-medium text-slate-800">{entry.track}</span>
                  <span className="flex flex-wrap items-center gap-x-1.5 text-sm text-slate-600">
                    {entry.steps.map((step, index) => <span key={index}>{index > 0 && <span className="mr-1.5 text-slate-300">→</span>}{step}</span>)}
                    {saved && <span className="font-medium text-emerald-700">· đã lưu</span>}
                    {entry.alerted && <span className="font-medium text-amber-700">· khớp danh sách theo dõi</span>}
                  </span>
                </>
              )
              const className = cx(
                'grid w-full grid-cols-[4.5rem_8rem_minmax(0,1fr)] items-start gap-2 rounded border border-l-4 border-slate-200 bg-white px-2.5 py-1.5 text-left max-sm:grid-cols-[4.5rem_minmax(0,1fr)]',
                ENTRY_TONE[entry.kind === 'rejected' ? 'rejected' : entry.status] || 'border-l-slate-300',
              )
              return (
                <li key={entry.id}>
                  {saved ? <button type="button" onClick={() => setOpened(entry)} className={cx(className, 'hover:border-slate-400')}>{body}</button> : <div className={className}>{body}</div>}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">{active ? 'Chưa có xe nào được xử lý xong kể từ khi mở trang.' : 'Camera chưa chạy.'}</p>
        )}
      </section>
      {opened && <TrackEvidence onClose={() => setOpened(null)} track={{ resultId: opened.resultId, text: opened.text, status: opened.status, capturedFrom: opened.at }} />}
    </div>
  )
}

export default PipelineView

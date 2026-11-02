import { useState } from 'react'
import { pipelineSteps } from '../lib/pipelineText.js'
import { TrackEvidence } from './LiveFeed.jsx'

const time = (value) => (value ? new Date(value).toLocaleTimeString('vi-VN') : '')

function Breakdown({ items }) {
  const total = items.reduce((sum, [, count]) => sum + count, 0)
  if (!total) return null
  return (
    <ul className="pipeline-breakdown">
      {items.map(([label, count]) => (
        <li key={label}>
          <span>{label}</span>
          <i style={{ width: `${Math.max(4, (100 * count) / total)}%` }} />
          <b>{count.toLocaleString('vi-VN')}</b>
        </li>
      ))}
    </ul>
  )
}

/**
 * What the worker does in the background for this camera: each step of the live pipeline
 * with its counters, then one line per track as it is dropped or read.
 */
function PipelineView({ session, traces, active }) {
  const [opened, setOpened] = useState(null)
  const steps = pipelineSteps(session)
  return (
    <div className="pipeline">
      {steps ? (
        <ol className="pipeline-steps">
          {steps.map((step, index) => (
            <li className="pipeline-step" key={step.key}>
              <header><span>{index + 1}</span><strong>{step.title}</strong></header>
              <p>{step.what}</p>
              <dl>
                {step.metrics.map(([label, value]) => (
                  <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                ))}
              </dl>
              {step.breakdown && <Breakdown items={step.breakdown} />}
            </li>
          ))}
        </ol>
      ) : (
        <p className="live-muted">{active ? 'Đang chờ số liệu đầu tiên từ worker…' : 'Bật phiên để xem worker xử lý luồng camera từng bước.'}</p>
      )}

      <h3 className="pipeline-log-title">Nhật ký xử lý từng track</h3>
      <p className="live-muted">Mỗi dòng là một chiếc xe worker vừa xử lý xong: bị bỏ vì thiếu ảnh tốt, hoặc đã đọc biển. Bấm dòng đã lưu để xem bằng chứng.</p>
      {traces.length ? (
        <ul className="pipeline-log">
          {traces.map((entry) => {
            const saved = Boolean(entry.resultId)
            const body = (
              <>
                <time>{time(entry.at)}</time>
                <span className="pipeline-log-track">{entry.track}</span>
                <span className="pipeline-log-steps">
                  {entry.steps.map((step, index) => <span key={index}>{step}</span>)}
                  {saved && <span className="saved">đã lưu</span>}
                  {entry.alerted && <span className="alert">khớp watchlist</span>}
                </span>
              </>
            )
            return (
              <li className={`pipeline-log-entry ${entry.kind} ${entry.status || ''}`} key={entry.id}>
                {saved ? (
                  <button onClick={() => setOpened(entry)} type="button">{body}</button>
                ) : (
                  <div>{body}</div>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="live-empty">{active ? 'Chưa có xe nào được xử lý xong kể từ khi mở trang.' : 'Chưa chạy.'}</p>
      )}
      {opened && (
        <TrackEvidence
          onClose={() => setOpened(null)}
          track={{ resultId: opened.resultId, text: opened.text, status: opened.status, capturedFrom: opened.at }}
        />
      )}
    </div>
  )
}

export default PipelineView

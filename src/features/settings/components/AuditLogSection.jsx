import { useEffect, useState } from 'react'
import { listAuditLogs } from '../../../api/audit.js'
import { AUDIT_FILTERS, auditActionLabel, auditDetail } from '../../../lib/auditText.js'
import { Button, Card, ErrorState } from '../../../ui'

const PAGE = 50

/** Who did what (administrators only): sign-ins, plate searches, journeys, evidence and changes. */
export function AuditLogSection() {
  const [action, setAction] = useState('')
  const [day, setDay] = useState('')
  const [offset, setOffset] = useState(0)
  const [page, setPage] = useState(null)
  const [error, setError] = useState(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let cancelled = false
    // A chosen day covers that local calendar day.
    const from = day ? new Date(`${day}T00:00:00`) : undefined
    const to = day ? new Date(`${day}T23:59:59.999`) : undefined
    listAuditLogs({ action, from, to, limit: PAGE, offset })
      .then((data) => {
        if (cancelled) return
        setPage(data)
        setError(null)
      })
      .catch((loadError) => !cancelled && setError(loadError))
    return () => {
      cancelled = true
    }
  }, [action, day, offset, retry])

  const items = page?.items || []
  return (
    <Card icon="policy" title="Nhật ký truy cập">
      <p className="text-sm text-slate-500 mb-3">
        Ghi lại đăng nhập, tra cứu biển số, xem hành trình và bằng chứng, xuất dữ liệu, thay đổi camera, watchlist và tài khoản. Không lưu mật khẩu hay token.
      </p>
      <div className="audit-filters">
        <select aria-label="Lọc theo hành động" onChange={(e) => { setAction(e.target.value); setOffset(0) }} value={action}>
          {AUDIT_FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <input aria-label="Lọc theo ngày" onChange={(e) => { setDay(e.target.value); setOffset(0) }} type="date" value={day} />
        <Button icon="refresh" onClick={() => setRetry((n) => n + 1)} size="sm" variant="secondary">Làm mới</Button>
      </div>
      {error ? <ErrorState error={error} onRetry={() => setRetry((n) => n + 1)} /> : (
        <>
          <table className="audit-table">
            <thead>
              <tr><th>Thời gian</th><th>Người dùng</th><th>Hành động</th><th>Chi tiết</th><th>IP</th></tr>
            </thead>
            <tbody>
              {items.map((entry) => (
                <tr key={entry.id}>
                  <td>{new Date(entry.created_at).toLocaleString('vi-VN')}</td>
                  <td>{entry.user_email || (entry.user_id ? entry.user_id.slice(0, 8) : '—')}</td>
                  <td className={entry.action === 'auth.login_failed' ? 'text-red-700 font-semibold' : ''}>{auditActionLabel(entry.action)}</td>
                  <td>{auditDetail(entry) || '—'}</td>
                  <td className="font-mono text-xs">{entry.ip || '—'}</td>
                </tr>
              ))}
              {page && !items.length && <tr><td className="text-slate-500" colSpan="5">Không có mục nào.</td></tr>}
              {!page && <tr><td className="text-slate-500" colSpan="5">Đang tải…</td></tr>}
            </tbody>
          </table>
          {page && page.total > PAGE && (
            <div className="flex items-center justify-between gap-2 mt-3 text-sm">
              <span>{offset + 1}–{Math.min(offset + PAGE, page.total)} / {page.total}</span>
              <span className="flex gap-2">
                <Button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))} size="sm" variant="secondary">Mới hơn</Button>
                <Button disabled={offset + PAGE >= page.total} onClick={() => setOffset(offset + PAGE)} size="sm" variant="secondary">Cũ hơn</Button>
              </span>
            </div>
          )}
        </>
      )}
    </Card>
  )
}

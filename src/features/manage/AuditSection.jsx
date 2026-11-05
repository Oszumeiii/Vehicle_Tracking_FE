import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listAuditLogs } from '../../api/audit.js'
import { AUDIT_FILTERS, auditActionLabel, auditDetail } from '../../lib/auditText.js'
import { formatDateTime, formatNumber, formatRelative } from '../../lib/format'
import { Button, EmptyState, ErrorState, Field, Input, PageHeader, Select, SkeletonList, Table, Td, Th, Toolbar, Tr } from '../../ui'

const PAGE = 50

/** Who did what (administrators only): sign-ins, plate searches, journeys, reviews and changes. */
export function AuditSection() {
  const [action, setAction] = useState('')
  const [day, setDay] = useState('')
  const [offset, setOffset] = useState(0)
  const logs = useQuery({
    queryKey: ['audit', action, day, offset],
    // A chosen day covers that local calendar day.
    queryFn: () => listAuditLogs({
      action, limit: PAGE, offset,
      from: day ? new Date(`${day}T00:00:00`) : undefined,
      to: day ? new Date(`${day}T23:59:59.999`) : undefined,
    }),
    placeholderData: keepPreviousData,
  })
  const items = logs.data?.items || []
  const total = logs.data?.total ?? 0
  const filtered = Boolean(action || day)

  return (
    <>
      <PageHeader
        title="Nhật ký"
        description="Đăng nhập, tra cứu biển số, xem hành trình, duyệt, xuất dữ liệu và thay đổi cấu hình. Không lưu mật khẩu hay token."
        actions={<Button icon="refresh" loading={logs.isFetching && !logs.isPending} onClick={() => logs.refetch()}>Làm mới</Button>}
      />
      <Toolbar className="mb-4">
        <Field label="Hành động" className="w-full sm:w-64">
          {(props) => (
            <Select {...props} value={action} onChange={(event) => { setAction(event.target.value); setOffset(0) }}>
              {AUDIT_FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Ngày" className="w-full sm:w-44">
          {(props) => <Input {...props} type="date" value={day} onChange={(event) => { setDay(event.target.value); setOffset(0) }} />}
        </Field>
        {filtered && <Button variant="ghost" onClick={() => { setAction(''); setDay(''); setOffset(0) }}>Xóa bộ lọc</Button>}
      </Toolbar>
      <div className="rounded-lg border border-slate-200 bg-white">
        {logs.isPending ? <SkeletonList className="p-4" rows={8} /> : logs.isError ? <ErrorState error={logs.error} onRetry={() => logs.refetch()} /> : !items.length ? (
          <EmptyState icon="receipt_long" title={filtered ? 'Không có mục nào khớp bộ lọc' : 'Nhật ký trống'} />
        ) : (
          <>
            <Table label="Nhật ký hoạt động">
              <thead><tr><Th>Thời gian</Th><Th>Người dùng</Th><Th>Hành động</Th><Th>Chi tiết</Th><Th>Địa chỉ IP</Th></tr></thead>
              <tbody>
                {items.map((entry) => (
                  <Tr key={entry.id}>
                    <Td className="whitespace-nowrap text-sm text-slate-600"><span title={formatRelative(entry.created_at)}>{formatDateTime(entry.created_at, { seconds: true })}</span></Td>
                    <Td className="max-w-[14rem] truncate">{entry.user_email || (entry.user_id ? entry.user_id.slice(0, 8) : '—')}</Td>
                    <Td className={entry.action === 'auth.login_failed' ? 'font-medium text-red-700' : undefined}>{auditActionLabel(entry.action)}</Td>
                    <Td className="text-sm text-slate-600">{auditDetail(entry) || '—'}</Td>
                    <Td className="font-mono text-sm text-slate-500">{entry.ip || '—'}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <nav aria-label="Phân trang nhật ký" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-2.5">
              <span className="text-sm text-slate-500 tabular">{formatNumber(offset + 1)}–{formatNumber(offset + items.length)} / {formatNumber(total)}</span>
              <div className="flex gap-2">
                <Button size="sm" icon="chevron_left" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>Mới hơn</Button>
                <Button size="sm" iconRight="chevron_right" disabled={offset + PAGE >= total} onClick={() => setOffset(offset + PAGE)}>Cũ hơn</Button>
              </div>
            </nav>
          </>
        )}
      </div>
    </>
  )
}

export default AuditSection

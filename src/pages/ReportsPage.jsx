import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { useTabNavigate } from '../app/useTabNavigate'
import { ReportsTable } from '../features/reports/components/ReportsTable'
import { ReportInspectorPane } from '../features/reports/components/ReportInspectorPane'
import { reportService } from '../features/reports/services/reportService'
import { Button, PageHeader, ErrorState, Spinner, EmptyState, Modal } from '../ui'
import { useMediaQuery } from '../ui/useMediaQuery'
import { reportCsv } from '../lib/reportCsv'

const PAGE_SIZE = 25

export function ReportsPage() {
  const navigate = useTabNavigate()
  const wide = useMediaQuery('(min-width: 1280px)')
  const [searchParams, setSearchParams] = useSearchParams()
  const status = searchParams.get('status') || 'all'
  const requestedPage = Number(searchParams.get('page') || 1)
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const filters = {
    search: searchParams.get('plate') || '',
    status: ['all', 'pending', 'confirmed', 'corrected', 'unreadable', 'rejected'].includes(status) ? status : 'all',
    offset: (page - 1) * PAGE_SIZE,
  }
  const [selectedId, setSelectedId] = useState(null)
  const query = useQuery({
    queryKey: ['report-page', filters],
    queryFn: ({ signal }) => reportService.getCasePage({ ...filters, limit: PAGE_SIZE, signal }),
    placeholderData: keepPreviousData,
    retry: false,
  })
  const cases = query.data?.items || []
  const total = query.data?.total ?? 0
  const selected = cases.find((item) => item.rawId === selectedId)
  const busy = query.isFetching || query.isError
  const applyFilters = (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const params = new URLSearchParams()
    const plate = String(form.get('plate') || '').trim().toUpperCase()
    if (plate) params.set('plate', plate)
    if (form.get('status') !== 'all') params.set('status', form.get('status'))
    setSearchParams(params)
    setSelectedId(null)
  }
  const changePage = (offset) => {
    const params = new URLSearchParams(searchParams)
    if (offset) params.set('page', String(Math.floor(offset / PAGE_SIZE) + 1))
    else params.delete('page')
    setSearchParams(params)
    setSelectedId(null)
  }
  const clearFilters = () => { setSearchParams({}); setSelectedId(null) }
  const hasFilters = Boolean(filters.search || filters.status !== 'all')
  const openVideo = (item) => navigate('dashboard', {
    jobId: item.jobId, mediaId: item.mediaId, appearanceId: item.rawId,
    startSeconds: item.startSeconds, endSeconds: item.endSeconds,
    plate: item.plate, videoSource: item.videoSource,
  })
  const exportPage = () => {
    const url = URL.createObjectURL(new Blob([reportCsv(cases)], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `bao-cao-trang-${Math.floor(filters.offset / PAGE_SIZE) + 1}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const inspector = selected && <ReportInspectorPane caseData={selected} onClose={() => setSelectedId(null)} onCaseUpdated={() => query.refetch()} onOpenVideoSession={openVideo} />
  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 md:p-6 bg-slate-50">
      <PageHeader title="Kết quả & duyệt" description="Đối chiếu biển số với bằng chứng và lưu kết quả kiểm duyệt." />
      <form key={`${filters.search}:${filters.status}`} onSubmit={applyFilters} aria-label="Lọc kết quả" className="bg-white border border-slate-200 rounded-xl p-4 mb-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 basis-full sm:basis-auto flex-1 min-w-0 text-sm font-medium">
          Tìm biển số
          <input name="plate" defaultValue={filters.search} autoComplete="off" spellCheck={false} placeholder="VD: 43A-123.45" className="w-full min-w-0 h-11 px-3 border border-slate-300 rounded-lg font-mono uppercase" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Trạng thái duyệt
          <select name="status" defaultValue={filters.status} className="h-11 border border-slate-300 rounded-lg px-3">
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt</option>
            <option value="confirmed">Đã xác nhận</option>
            <option value="corrected">Đã sửa</option>
            <option value="unreadable">Không đọc được</option>
            <option value="rejected">Loại bỏ</option>
          </select>
        </label>
        <Button type="submit" icon="search">Áp dụng</Button>
        {hasFilters && <Button variant="ghost" onClick={clearFilters}>Xóa bộ lọc</Button>}
        <Button variant="secondary" onClick={exportPage} disabled={busy || !cases.length} icon="download">Xuất trang hiện tại (CSV)</Button>
      </form>
      {query.isError && <ErrorState error={query.error} onRetry={() => query.refetch()} />}
      {query.isFetching && <div role="status" className="flex items-center gap-2 py-3 text-sm"><Spinner size="sm" />Đang tải kết quả…</div>}
      {!query.isPending && !query.isError && (
        <>
          <p className="text-sm text-slate-600 mb-3" aria-live="polite">
            {query.isPlaceholderData ? 'Đang cập nhật bộ lọc; tạm hiển thị trang trước.' : `${total.toLocaleString('vi-VN')} bản ghi khớp bộ lọc · Hiển thị ${cases.length ? filters.offset + 1 : 0}–${filters.offset + cases.length}`}
          </p>
          {!cases.length ? <EmptyState title={hasFilters ? 'Không có kết quả khớp bộ lọc' : 'Chưa có kết quả nhận diện'} description="Thử bộ lọc khác hoặc phân tích video để có kết quả." action={hasFilters ? <Button variant="secondary" onClick={clearFilters}>Xóa bộ lọc</Button> : <Button onClick={() => navigate('dashboard')}>Mở tra cứu video</Button>} /> : (
            <div className="flex items-start gap-5" aria-busy={query.isFetching}>
              <div className="min-w-0 flex-1">
                <ReportsTable cases={cases} selectedCaseId={selected?.id} onSelectCase={(item) => setSelectedId(item.rawId)} onOpenVideoSession={openVideo} disabled={busy} />
              </div>
              {wide && inspector}
            </div>
          )}
          <nav aria-label="Phân trang kết quả" className="flex flex-wrap items-center justify-between gap-3 py-4">
            <Button variant="secondary" disabled={busy || !filters.offset} onClick={() => changePage(Math.max(0, filters.offset - PAGE_SIZE))}>Trang trước</Button>
            <span className="text-sm">Trang {Math.floor(filters.offset / PAGE_SIZE) + 1} / {Math.max(1, Math.ceil(total / PAGE_SIZE))}</span>
            <Button variant="secondary" disabled={busy || filters.offset + PAGE_SIZE >= total} onClick={() => changePage(filters.offset + PAGE_SIZE)}>Trang sau</Button>
          </nav>
          {!wide && <Modal open={Boolean(selected)} onClose={() => setSelectedId(null)} title="Chi tiết kết quả" size="lg">{inspector}</Modal>}
        </>
      )}
    </div>
  )
}
export default ReportsPage

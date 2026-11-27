import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useTabNavigate } from '../app/useTabNavigate'
import { reportService } from '../features/reports/services/reportService'
import { listCameras, similarPlates } from '../api/live.js'
import { ResultDetail } from '../features/results/ResultDetail'
import { reportCsv } from '../lib/reportCsv'
import { REVIEW_STATUS } from '../lib/labels'
import { formatDateTime, formatNumber, formatRelative, truncateMiddle } from '../lib/format'
import { matchLabel } from '../lib/plateMatch'
import { cleanPlate } from '../lib/journey'
import { changesBadge, changesText, similarTiers } from '../lib/similar.js'
import {
  Badge, Button, ConfidenceBadge, Drawer, EmptyState, ErrorState, EvidenceImage, Notice, Page, PlateBadge, PlateInput,
  SegmentedControl, Select, SkeletonList, StatusBadge, Table, Td, Th, Toolbar, Tr, useShortcut,
} from '../ui'
import { useMediaQuery } from '../ui/useMediaQuery'
import { STATUSES, readResultFilters, writeResultFilters } from '../lib/resultFilters'

const PAGE_SIZE = 25

function SourceCell({ item }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-base text-slate-800" title={item.videoSource}>{truncateMiddle(item.videoSource, 34)}</p>
      <p className="text-sm text-slate-500">
        {item.origin === 'live' ? 'Camera live' : <>Video tải lên · <span className="font-mono">{item.videoTimeFormatted}</span></>}
      </p>
    </div>
  )
}

/** Why an approximate-search result matched (model alternative, often-confused character...). */
function MatchBadge({ item, query }) {
  if (item.matchChanges?.length)
    return <Badge tone="warning" title={`Khác biển đang tìm ở ký tự dễ nhầm: ${changesText(item.matchChanges)}`}>{changesBadge(item.matchChanges)}</Badge>
  const label = query ? matchLabel(item, query) : null
  return label ? <Badge tone={label.tone} title={label.title}>{label.text}</Badge> : null
}

/** The plates read with look-alike characters of the searched one (I/1, B/8...); a click searches it. */
function SimilarChips({ plate, onPick }) {
  const [more, setMore] = useState(false)
  const clean = cleanPlate(plate)
  const query = useQuery({
    queryKey: ['similar', clean],
    queryFn: () => similarPlates(clean),
    enabled: clean.length >= 5,
    staleTime: 30_000,
    retry: false,
  })
  if (clean.length < 5 || !query.data) return null
  const tiers = similarTiers(query.data.similar)
  const near = [...tiers.same, ...tiers.one]
  if (!near.length && !tiers.more.length) return null
  const chip = (item) => (
    <button
      key={item.plate}
      type="button"
      onClick={() => onPick(item.plate)}
      title={`${changesText(item.changes)} · ${formatNumber(item.reads)} lượt. Bấm để xem biển này.`}
      className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-sm text-amber-900 hover:bg-amber-100"
    >
      <span className="font-mono font-semibold">{item.plate}</span>
      <span>{changesBadge(item.changes)}</span>
      <span className="text-amber-700">· {formatNumber(item.reads)} lượt</span>
    </button>
  )
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Biển gần giống">
      <span className="text-sm text-slate-600">Biển gần giống (ký tự dễ nhầm):</span>
      {near.map(chip)}
      {more
        ? tiers.more.map(chip)
        : tiers.more.length > 0 && (
          <button type="button" onClick={() => setMore(true)} className="text-sm text-slate-600 underline-offset-2 hover:underline">
            +{formatNumber(tiers.more.length)} biển lệch 2 ký tự (ít chắc hơn)
          </button>
        )}
    </div>
  )
}

function WhenCell({ item }) {
  if (!item.capturedAt) return <span className="text-slate-400">—</span>
  return <span className="whitespace-nowrap text-sm text-slate-600" title={formatDateTime(item.capturedAt, { seconds: true })}>{formatRelative(item.capturedAt)}</span>
}

export function ResultsPage() {
  const go = useTabNavigate()
  const wide = useMediaQuery('(min-width: 1280px)')
  const tablet = useMediaQuery('(min-width: 768px)')
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readResultFilters(searchParams)
  const [plateDraft, setPlateDraft] = useState(filters.search)
  const [appliedSearch, setAppliedSearch] = useState(filters.search)
  // Back/forward or a link changed the plate in the URL: show it in the box.
  if (filters.search !== appliedSearch) { setAppliedSearch(filters.search); setPlateDraft(filters.search) }
  const [selectedId, setSelectedId] = useState(null)
  const plateRef = useRef(null)

  const update = useCallback((changes) => {
    setSearchParams(writeResultFilters({ ...readResultFilters(searchParams), page: 1, ...changes }))
    setSelectedId(null)
  }, [searchParams, setSearchParams])

  // Typing filters after a short pause; the URL keeps the applied value.
  useEffect(() => {
    if (plateDraft === filters.search) return undefined
    const timer = setTimeout(() => update({ search: plateDraft.trim() }), 350)
    return () => clearTimeout(timer)
  }, [plateDraft, filters.search, update])

  useShortcut('/', useCallback(() => plateRef.current?.focus(), []))

  const query = useQuery({
    queryKey: ['results', filters.search, filters.match, filters.status, filters.origin, filters.view, filters.queue, filters.page],
    queryFn: ({ signal }) => reportService.getCasePage({
      search: filters.search, match: filters.match, status: filters.status, origin: filters.origin,
      groupBy: filters.view === 'plates' && !filters.queue ? 'sighting' : undefined, queue: filters.queue,
      limit: PAGE_SIZE, offset: (filters.page - 1) * PAGE_SIZE, signal,
    }),
    placeholderData: keepPreviousData,
    retry: false,
  })
  // Live rows carry only the camera id; show the camera's name instead of a generic "Camera live".
  const cameras = useQuery({ queryKey: ['cameras'], queryFn: listCameras, staleTime: 60_000 })
  const cameraNames = Object.fromEntries((cameras.data || []).map((camera) => [camera.id, camera.name]))
  const items = (query.data?.items || []).map((item) => (item.origin === 'live' && cameraNames[item.streamSourceId] ? { ...item, videoSource: cameraNames[item.streamSourceId] } : item))
  const total = query.data?.total ?? 0
  const offset = (filters.page - 1) * PAGE_SIZE
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  // In quick review the first read opens by itself; reviewing one moves on to the next.
  const openId = selectedId ?? (filters.queue ? items[0]?.rawId ?? null : null)
  const selectedIndex = items.findIndex((item) => item.rawId === openId)
  const selected = selectedIndex >= 0 ? items[selectedIndex] : null
  const hasFilters = Boolean(filters.search || filters.status !== 'all' || filters.origin !== 'all' || filters.queue)

  const clearFilters = () => { setPlateDraft(''); setSearchParams(filters.view === 'plates' ? { view: 'plates' } : {}); setSelectedId(null) }
  const openVideo = (item) => go('dashboard', {
    jobId: item.jobId, mediaId: item.mediaId, appearanceId: item.rawId,
    startSeconds: item.startSeconds, endSeconds: item.endSeconds, plate: item.plate, videoSource: item.videoSource,
  })
  const afterReview = async (moveOn) => {
    const next = items[selectedIndex + 1]?.rawId
    await query.refetch()
    if (moveOn && next) setSelectedId(next)
  }
  const exportPage = () => {
    const url = URL.createObjectURL(new Blob([reportCsv(items)], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `ket-qua-trang-${filters.page}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  // The plate an approximate search looked for: its results say why they matched.
  const fuzzyQuery = filters.search && (filters.match === 'fuzzy' || filters.match === 'similar') ? filters.search : ''
  const detail = selected && (
    <ResultDetail item={selected} onClose={() => setSelectedId(null)} onReviewed={afterReview} onOpenVideo={openVideo} compact={!wide} query={fuzzyQuery} quick={filters.queue} />
  )
  const grouped = filters.view === 'plates'

  return (
    <Page
      title="Kết quả"
      description="Biển số đã nhận diện từ video và camera. Chọn một dòng để xem ảnh và duyệt."
      wide
      actions={<Button icon="download" onClick={exportPage} disabled={!items.length || query.isFetching}>Xuất CSV trang này</Button>}
    >
      <Toolbar className="mb-4" role="search" aria-label="Lọc kết quả">
        <div className="w-full sm:w-64">
          <label htmlFor="results-plate" className="sr-only">Biển số</label>
          <PlateInput id="results-plate" ref={plateRef} value={plateDraft} onChange={setPlateDraft} placeholder="Tìm biển số  ( / )" />
        </div>
        <Select aria-label="Cách so khớp" value={filters.match} onChange={(event) => update({ match: event.target.value })} disabled={!filters.search} className="w-auto" title="Gần đúng: cả biển máy đọc nhầm 1 ký tự và biển model đã cân nhắc; khả năng cao xếp trước. Xấp xỉ: biển cần tìm và các biển chỉ khác 1–2 ký tự dễ nhầm (I/1, B/8, 6/8…), lệch ít xếp trước">
          <option value="contains">Chứa chuỗi</option>
          <option value="exact">Khớp chính xác</option>
          <option value="fuzzy">Gần đúng</option>
          <option value="similar">Xấp xỉ (ký tự dễ nhầm)</option>
        </Select>
        <Select aria-label="Trạng thái duyệt" value={filters.status} onChange={(event) => update({ status: event.target.value })} className="w-auto">
          <option value="all">Mọi trạng thái duyệt</option>
          {STATUSES.slice(1).map((status) => <option key={status} value={status}>{REVIEW_STATUS[status].label}</option>)}
        </Select>
        <Select aria-label="Nguồn" value={filters.origin} onChange={(event) => update({ origin: event.target.value })} className="w-auto">
          <option value="all">Mọi nguồn</option>
          <option value="upload">Video tải lên</option>
          <option value="live">Camera live</option>
        </Select>
        <Button
          variant={filters.queue ? 'primary' : 'secondary'}
          icon="bolt"
          onClick={() => update({ queue: !filters.queue })}
          title="Lần lượt duyệt các biển camera live có độ tin cậy thấp, ảnh đủ lớn, chưa ai duyệt"
        >
          {filters.queue ? 'Đang duyệt nhanh' : 'Duyệt nhanh'}
        </Button>
        {hasFilters && <Button variant="ghost" onClick={clearFilters}>Xóa bộ lọc</Button>}
        <SegmentedControl
          className="sm:ml-auto"
          label="Cách hiển thị"
          value={filters.view}
          onChange={(view) => update({ view })}
          options={[
            { value: 'reads', label: 'Từng lượt đọc', hint: 'Mỗi dòng là một lần hệ thống đọc biển số' },
            { value: 'plates', label: 'Gộp theo lượt xe', hint: 'Gộp các lượt đọc liên tiếp của cùng một xe trên một camera' },
          ]}
        />
      </Toolbar>

      {filters.search && !filters.queue && (
        <SimilarChips plate={filters.search} onPick={(plate) => { setPlateDraft(plate); update({ search: plate, match: 'exact' }) }} />
      )}
      {filters.queue && (
        <Notice className="mb-4" title={`Duyệt nhanh: còn ${formatNumber(total)} biển tin cậy thấp chưa duyệt`}>
          Biển camera live có ảnh crop từ 50 px, độ tin cậy dưới ngưỡng, sắp từ tin cậy cao xuống thấp. Xem 5 ảnh rồi Xác nhận, Sửa hoặc đánh dấu Không đọc được; biển kế tiếp tự mở. Khi model có cách đọc khác, bấm phím 1–4 để chọn.
        </Notice>
      )}
      <div className="flex min-w-0 items-start gap-5">
        <div className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white" aria-busy={query.isFetching}>
          {query.isPending ? (
            <SkeletonList className="p-4" rows={8} />
          ) : query.isError ? (
            <ErrorState error={query.error} onRetry={() => query.refetch()} />
          ) : !items.length ? (
            <EmptyState
              icon={hasFilters ? 'search' : 'fact_check'}
              title={hasFilters ? 'Không có kết quả khớp bộ lọc' : 'Chưa có kết quả nhận diện'}
              description={hasFilters ? 'Thử cách so khớp "Gần đúng" hoặc bỏ bớt bộ lọc.' : 'Phân tích một video hoặc bật một camera live để có kết quả ở đây.'}
              action={hasFilters ? <Button onClick={clearFilters}>Xóa bộ lọc</Button> : <Button variant="primary" icon="video_search" onClick={() => go('dashboard')}>Mở tra cứu video</Button>}
            />
          ) : tablet ? (
            <Table label="Kết quả nhận diện">
              <thead>
                <tr>
                  {!(wide && selected) && <Th className="w-28">Ảnh</Th>}
                  <Th>Biển số</Th>
                  <Th>Nguồn</Th>
                  <Th>Ghi nhận</Th>
                  <Th>Máy đọc</Th>
                  <Th>Duyệt</Th>
                  {grouped && <Th align="right">Lượt đọc</Th>}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <Tr key={item.rawId} selected={item.rawId === openId} onClick={() => setSelectedId(item.rawId === openId ? null : item.rawId)}>
                    {!(wide && selected) && <Td><EvidenceImage src={item.croppedPlateImage} alt="" ratio="3 / 1" className="w-24" label="" /></Td>}
                    <Td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <PlateBadge plate={item.plate} />
                        <MatchBadge item={item} query={fuzzyQuery} />
                      </div>
                    </Td>
                    <Td className="max-w-[16rem]"><SourceCell item={item} /></Td>
                    <Td><WhenCell item={item} /></Td>
                    <Td>{item.confidenceStatus ? <ConfidenceBadge status={item.confidenceStatus} /> : <span className="text-sm text-slate-500">{item.machineStatusLabel}</span>}</Td>
                    <Td><StatusBadge map={REVIEW_STATUS} value={item.reviewStatus} /></Td>
                    {grouped && <Td align="right">{formatNumber(item.sightingCount || 1)}</Td>}
                  </Tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((item) => (
                <li key={item.rawId}>
                  <button type="button" onClick={() => setSelectedId(item.rawId)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                    <EvidenceImage src={item.croppedPlateImage} alt="" ratio="3 / 1" className="w-20 shrink-0" label="" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5"><PlateBadge plate={item.plate} size="sm" /><StatusBadge map={REVIEW_STATUS} value={item.reviewStatus} /><MatchBadge item={item} query={fuzzyQuery} /></div>
                      <p className="mt-1 truncate text-sm text-slate-500">{truncateMiddle(item.videoSource, 28)} · {item.capturedAt ? formatRelative(item.capturedAt) : item.videoTimeFormatted}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {!query.isPending && !query.isError && total > 0 && (
            <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-2.5">
              <span className="text-sm text-slate-500 tabular" aria-live="polite">
                {formatNumber(offset + 1)}–{formatNumber(offset + items.length)} / {formatNumber(total)} {grouped ? 'lượt xe' : 'lượt đọc'}
              </span>
              <div className="flex items-center gap-2">
                <Button size="sm" icon="chevron_left" disabled={filters.page <= 1 || query.isFetching} onClick={() => update({ page: filters.page - 1 })}>Trước</Button>
                <span className="text-sm text-slate-600 tabular">Trang {filters.page}/{pages}</span>
                <Button size="sm" iconRight="chevron_right" disabled={filters.page >= pages || query.isFetching} onClick={() => update({ page: filters.page + 1 })}>Sau</Button>
              </div>
            </nav>
          )}
        </div>

        {wide && selected && (
          <aside aria-label="Chi tiết kết quả" className="sticky top-0 w-[400px] shrink-0 rounded-lg border border-slate-200 bg-white p-4">
            {detail}
          </aside>
        )}
      </div>

      {!wide && (
        <Drawer
          open={Boolean(selected)}
          onClose={() => setSelectedId(null)}
          title={selected?.plate || 'Chưa đọc được biển số'}
          description={selected ? `${selected.statusLabel} · ${truncateMiddle(selected.videoSource, 40)}` : undefined}
        >
          {detail}
        </Drawer>
      )}
    </Page>
  )
}

export default ResultsPage

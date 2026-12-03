import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { REVIEW_STATUS } from '../../lib/labels'
import { formatTimecode } from '../../lib/format'
import { changesBadge, changesText, plateTwin } from '../../lib/similar.js'
import { CandidateList, ReadingList } from '../live/Readings'
import { useReadings } from '../live/useReadings'
import { downloadPlateImage } from '../../services/apiClient'
import { Badge, Button, ConfidenceBadge, DetailList, EmptyState, EvidenceImage, Menu, PlateBadge, Select, StatusBadge, cx } from '../../ui'

/**
 * The other ways the selected plate could have been read (the model's alternatives for this read,
 * then one character the models confuse most), each said found in this video, with a jump to it,
 * or not. allSegments: every result of the video.
 */
function SegmentReadings({ segment, jobId, allSegments, onSelect }) {
  const { data, error, short } = useReadings(segment.plate, { jobId, resultId: segment.rawId })
  if (short || error || (data && !data.variants.length && !data.candidates?.length)) return null
  const inVideo = (plate) => allSegments.find((item) => item.searchable && (item.plate === plate || plateTwin(item.plate) === plate))
  const where = (variant) => {
    const found = inVideo(variant.plate)
    return found ? (
      <button type="button" onClick={() => onSelect(found)} className="rounded-md px-1.5 py-0.5 font-medium text-blue-700 hover:bg-blue-50">
        có trong video lúc <span className="font-mono">{formatTimecode(found.startSeconds, { tenths: false })}</span>
      </button>
    ) : <span className="text-slate-500">không có trong video này</span>
  }
  return (
    <div className="flex flex-col gap-3">
      <CandidateList data={data} aside={where} />
      {(!data || data.variants.length > 0) && <div className="flex flex-col gap-1">
      <p className="text-sm font-medium text-slate-700"><Badge tone="warning">Khớp gần đúng</Badge> <span className="font-normal text-slate-500">có thể đọc thành, ký tự model hay nhầm</span></p>
      {!data ? (
        <p className="text-sm text-slate-500">Đang tải các cách đọc khác…</p>
      ) : (
        <ReadingList variants={data.variants} limit={4} aside={where} />
      )}
      </div>}
    </div>
  )
}

/** Plates found in the video, best match first. The selected one shows its details and actions. */
export function MatchList({ segments, allSegments = segments, jobId, total, activeId, onSelect, onReview, topK, onTopKChange, searched }) {
  const navigate = useNavigate()
  const listRef = useRef(null)
  useEffect(() => {
    listRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  return (
    <aside aria-label="Kết quả trong video" className="flex min-h-0 flex-col border-slate-200 bg-white lg:w-[380px] lg:shrink-0 lg:border-l">
      <header className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5">
        <h2 className="text-base font-semibold text-slate-900">
          Xe trong video <span className="font-normal text-slate-500 tabular">({topK === 'all' || total <= segments.length ? total : `${segments.length}/${total}`})</span>
        </h2>
        <Select aria-label="Số kết quả hiển thị" value={topK} onChange={(event) => onTopKChange(event.target.value)} className="h-8 w-auto max-md:h-10">
          {['3', '5', '10', '20'].map((count) => <option key={count} value={count}>{count} lượt đầu</option>)}
          <option value="all">Tất cả</option>
        </Select>
      </header>

      {!segments.length ? (
        <EmptyState compact icon="search" title="Không có biển số nào" description="Video này không có xe nào đủ rõ để đọc biển số." />
      ) : (
        <ol ref={listRef} className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
          {segments.map((segment, index) => {
            const active = segment.id === activeId
            return (
              <li key={segment.id} aria-current={active} className={cx(active && 'bg-blue-50/60')}>
                <button type="button" onClick={() => onSelect(segment)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                  <span className="w-5 shrink-0 text-right text-sm text-slate-400 tabular">{index + 1}</span>
                  <EvidenceImage src={segment.cropImage} alt="" ratio="3 / 1" className="w-20 shrink-0" label="" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <PlateBadge plate={segment.plate} size="sm" />
                      {searched && segment.match === 'exact' && <Badge tone="success">Khớp hoàn toàn</Badge>}
                      {searched && segment.match === 'lookalike' && <Badge tone="warning" title={`Khác biển đang tìm ở ký tự model hay nhầm: ${changesText(segment.changes)}`}>{changesBadge(segment.changes)}</Badge>}
                      {searched && segment.match === 'near' && <Badge tone="warning">Khớp gần đúng {segment.similarity}%</Badge>}
                    </span>
                    <span className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                      <span className="font-mono">{formatTimecode(segment.startSeconds)}</span>
                      {segment.reviewStatus && segment.reviewStatus !== 'pending' && <StatusBadge map={REVIEW_STATUS} value={segment.reviewStatus} dot={false} />}
                    </span>
                  </span>
                </button>
                {active && (
                  <div className="flex flex-col gap-3 px-4 pb-4 pl-12">
                    <DetailList
                      className="text-sm"
                      items={[
                        ['Máy đọc', segment.machineStatusLabel],
                        segment.confidenceStatus ? ['Độ tin cậy', <ConfidenceBadge key="c" status={segment.confidenceStatus} />] : null,
                        segment.formatValid !== undefined ? ['Định dạng', segment.formatValid ? 'Đúng mẫu biển số' : 'Không đúng mẫu biển số'] : null,
                        ['Đoạn', <span key="t" className="font-mono">{formatTimecode(segment.startSeconds)} – {formatTimecode(segment.endSeconds)}</span>],
                        ['Phương pháp', segment.method],
                      ]}
                    />
                    <SegmentReadings segment={segment} jobId={jobId} allSegments={allSegments} onSelect={onSelect} />
                    <div className="flex flex-wrap items-center gap-2">
                      <Button size="sm" variant="primary" icon="fact_check" onClick={() => onReview(segment)}>Duyệt</Button>
                      <Button size="sm" icon="download" disabled={!segment.cropImage} onClick={() => downloadPlateImage(segment.cropImage, segment.plate)}>Tải ảnh biển số</Button>
                      <Menu
                        label="Thao tác khác"
                        items={[
                          { label: 'Tải ảnh toàn cảnh', icon: 'image', disabled: !segment.frameImage, onClick: () => downloadPlateImage(segment.frameImage, `${segment.plate || 'xe'}_toan_canh`) },
                          { label: 'Xem hành trình của biển này', icon: 'route', disabled: !segment.plate, onClick: () => navigate(`/journey?plate=${encodeURIComponent(segment.plate)}`) },
                          { label: 'Mở trong Kết quả', icon: 'fact_check', disabled: !segment.plate, onClick: () => navigate(`/results?plate=${encodeURIComponent(segment.plate)}&match=exact`) },
                        ]}
                      />
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </aside>
  )
}

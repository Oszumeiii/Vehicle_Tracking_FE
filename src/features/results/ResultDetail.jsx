import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Badge, Button, ConfidenceBadge, DetailList, EvidenceImage, IconButton, PlateBadge, SegmentedControl, StatusBadge } from '../../ui'
import { REVIEW_STATUS } from '../../lib/labels'
import { formatDateTime, formatNumber, formatRelative } from '../../lib/format'
import { alternativeReadings, matchLabel } from '../../lib/plateMatch'
import { changesBadge, changesText, seenText } from '../../lib/similar.js'
import { CandidateList, ReadingList } from '../live/Readings'
import { useReadings } from '../live/useReadings'
import { downloadPlateImage } from '../../services/apiClient'
import { reportService } from '../reports/services/reportService'
import { ReviewPanel } from './ReviewPanel'

/**
 * Evidence and review for one result. `onReviewed(moveOn)` runs after a review is saved (moveOn = true)
 * or after a conflict made the data stale (moveOn = false). `query`: the plate an approximate search
 * looked for (explains the match); `quick`: quick review, where keys 1-4 pick the model's other readings.
 */
export function ResultDetail({ item, onClose, onReviewed, onOpenVideo, compact = false, query = '', quick = false }) {
  return <DetailContent key={`${item.rawId}:${item.revision}`} item={item} onClose={onClose} onReviewed={onReviewed} onOpenVideo={onOpenVideo} compact={compact} query={query} quick={quick} />
}

function DetailContent({ item, onClose, onReviewed, onOpenVideo, compact, query, quick }) {
  const navigate = useNavigate()
  const [image, setImage] = useState('crop')
  const reviewed = item.reviewStatus && item.reviewStatus !== 'pending'
  // The detail holds the decoder's other readings (older results have none).
  const detail = useQuery({
    queryKey: ['result-detail', item.rawId, item.revision],
    queryFn: () => reportService.getCaseById(item.rawId),
    staleTime: 60_000,
  })
  const alternatives = alternativeReadings(detail.data, item.plate)
  // "Có thể đọc thành", as on Camera live and Tra cứu video: the model's other readings of this
  // read first, then one character the models confuse most; each seen or not in the same camera
  // or video.
  const live = item.origin === 'live'
  const others = useReadings(item.plate, live ? { cameraId: item.streamSourceId, resultId: item.rawId } : { jobId: item.jobId, resultId: item.rawId })
  const variants = others.data?.variants || []
  // Where each other reading was seen: this camera, or this video.
  const seenAside = (reading) => (
    <span className={reading.reads ? 'font-medium text-blue-700' : 'text-slate-500'}>
      {reading.reads ? `Đã thấy ${seenText(reading, { video: !live })}` : live ? 'chưa thấy trên camera này' : 'không có trong video này'}
    </span>
  )
  const match = item.matchChanges?.length
    ? { text: changesBadge(item.matchChanges), title: `Khác biển đang tìm ở ký tự dễ nhầm: ${changesText(item.matchChanges)}`, tone: 'warning' }
    : query ? matchLabel(item, query) : null

  return (
    <div className="flex flex-col gap-5">
      {!compact && (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <PlateBadge plate={item.plate} size="lg" />
              <StatusBadge map={REVIEW_STATUS} value={item.reviewStatus} />
            </div>
            <p className="mt-1.5 truncate text-sm text-slate-500" title={item.videoSource}>{item.videoSource}</p>
          </div>
          {onClose && <IconButton icon="close" label="Đóng chi tiết" onClick={onClose} className="-mr-2 -mt-1" />}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <EvidenceImage
          src={image === 'crop' ? item.croppedPlateImage : item.frameImage}
          alt={image === 'crop' ? `Ảnh biển số ${item.plate || ''}` : 'Khung hình lúc phát hiện'}
          ratio={image === 'crop' ? '3 / 1' : '16 / 9'}
          dark
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl
            size="sm"
            label="Loại ảnh"
            value={image}
            onChange={setImage}
            options={[{ value: 'crop', label: 'Biển số' }, { value: 'frame', label: 'Toàn cảnh' }]}
          />
          <Button
            size="sm"
            variant="ghost"
            icon="download"
            disabled={!(image === 'crop' ? item.croppedPlateImage : item.frameImage)}
            onClick={() => downloadPlateImage(image === 'crop' ? item.croppedPlateImage : item.frameImage, image === 'crop' ? item.plate : `${item.plate || 'xe'}_toan_canh`)}
          >
            Tải ảnh
          </Button>
        </div>
      </div>

      {(item.origin !== 'live' && item.jobId) || item.plate ? (
        <div className="flex flex-wrap gap-2">
          {item.origin !== 'live' && item.jobId && <Button icon="play_circle" onClick={() => onOpenVideo(item)}>Xem video từ {item.videoTimeFormatted}</Button>}
          {item.plate && <Button icon="route" onClick={() => navigate(`/journey?plate=${encodeURIComponent(item.plate)}`)}>Xem hành trình</Button>}
        </div>
      ) : null}

      <DetailList
        items={[
          ['Máy đọc', <span key="m" className="flex flex-wrap items-center gap-2">{item.machineText ? <span className="font-mono">{item.machineText}</span> : null}<span className="text-slate-500">{item.machineStatusLabel}</span></span>],
          ['Độ tin cậy', item.confidenceStatus ? <ConfidenceBadge key="c" status={item.confidenceStatus} confidence={item.confidence ?? undefined} /> : null],
          match ? ['Độ khớp', <Badge key="d" tone={match.tone} title={match.title}>{match.text}</Badge>] : null,
          ['Nguồn', item.origin === 'live' ? 'Camera live' : 'Video tải lên'],
          item.origin !== 'live' ? ['Mốc trong video', <span key="t" className="font-mono">{item.videoTimeFormatted}</span>] : null,
          ['Ghi nhận lúc', item.capturedAt ? `${formatDateTime(item.capturedAt, { seconds: true })} · ${formatRelative(item.capturedAt)}` : null],
          item.sightingCount ? ['Gộp', `${formatNumber(item.sightingCount)} lượt đọc của cùng một xe`] : null,
          ['Phương pháp', item.recognitionMethod],
          ['Mã kết quả', <span key="id" className="font-mono text-sm text-slate-500">{item.rawId?.slice(0, 12)}</span>],
        ]}
      />

      {/* Full width, as on Camera live and Tra cứu video: in the label/value grid the lists were
          squeezed into the value column. */}
      {others.data?.candidates?.length || variants.length ? (
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4">
          <CandidateList data={others.data} aside={seenAside} />
          {variants.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-slate-700"><Badge tone="warning">Khớp gần đúng</Badge> <span className="font-normal text-slate-500">có thể đọc thành, ký tự model hay nhầm</span></p>
              <ReadingList variants={variants} limit={5} aside={seenAside} />
            </div>
          )}
        </div>
      ) : null}

      <section aria-labelledby="review-heading" className="border-t border-slate-200 pt-4">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h3 id="review-heading" className="text-base font-semibold text-slate-900">Duyệt kết quả</h3>
          {reviewed && <span className="text-sm text-slate-500">Đã duyệt · có thể duyệt lại</span>}
        </div>
        <ReviewPanel
          item={item}
          alternatives={item.reviewStatus === 'pending' ? alternatives : []}
          shortcuts={quick}
          onSaved={() => onReviewed?.(true)}
          onConflict={() => onReviewed?.(false)}
        />
      </section>
    </div>
  )
}

export default ResultDetail

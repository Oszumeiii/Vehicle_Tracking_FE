import { useEffect, useState } from 'react'
import { confidenceLabels, evidenceUrl, resultDetail, videoInfo, videoSrc } from '../../api/live.js'
import { MaterialIcon } from '../../components/common/MaterialIcon'
import { CONFIDENCE_STATUS, describe } from '../../lib/labels'
import { formatClock, formatNumber, formatRelative } from '../../lib/format'
import { Badge, Button, EmptyState, Modal, PlateBadge, Spinner, cx } from '../../ui'

/** Crop thumbnail loaded with the Bearer token; the object URL is revoked on unmount. */
function Crop({ detectionId, resultId }) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    let url = null
    let cancelled = false
    const load = async () => {
      let id = detectionId
      if (!id && resultId) {
        const detail = await resultDetail(resultId)
        id = detail.detections[Math.floor(detail.detections.length / 2)]?.id
      }
      if (id) url = await evidenceUrl(`/api/v2/detections/${id}/artifacts/crop`)
      if (cancelled) URL.revokeObjectURL(url)
      else setSrc(url)
    }
    load().catch(() => {})
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [detectionId, resultId])
  return (
    <div className="flex aspect-[3/1] w-full items-center justify-center overflow-hidden rounded bg-slate-100">
      {src ? <img alt="" src={src} className="h-full w-full object-contain" /> : <MaterialIcon name="car" className="text-[16px] text-slate-400" />}
    </div>
  )
}

/** A whole source frame with the detected plate outlined (bbox in frame pixels). */
function FrameWithBox({ frame, index }) {
  const [size, setSize] = useState(null)
  const box = frame.bbox && size
    ? {
        left: `${(frame.bbox[0] / size.width) * 100}%`, top: `${(frame.bbox[1] / size.height) * 100}%`,
        width: `${((frame.bbox[2] - frame.bbox[0]) / size.width) * 100}%`, height: `${((frame.bbox[3] - frame.bbox[1]) / size.height) * 100}%`,
      }
    : null
  return (
    <div className="relative overflow-hidden rounded-md bg-slate-900" style={{ aspectRatio: size ? `${size.width} / ${size.height}` : '16 / 9' }}>
      <img alt={`Khung hình ${index + 1}`} loading="lazy" onLoad={(event) => setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })} src={frame.src} className="h-full w-full object-contain" />
      {box && <span aria-hidden="true" className="absolute rounded-sm border-2 border-blue-400" style={box} />}
    </div>
  )
}

/** The track's video (its clip, or a cut of the camera recording), started where the plate shows up. */
function TrackVideo({ track, onRecording }) {
  const [info, setInfo] = useState(null)
  useEffect(() => {
    let cancelled = false
    videoInfo(track.resultId)
      .then((value) => !cancelled && setInfo(value))
      .catch(() => !cancelled && setInfo({ available: false }))
    return () => { cancelled = true }
  }, [track.resultId])
  if (!info) return <p className="flex items-center gap-2 text-sm text-slate-500"><Spinner size="sm" />Đang tìm video…</p>
  return (
    <div className="flex flex-col gap-2">
      {info.available ? (
        <video
          autoPlay
          controls
          muted
          className="aspect-video w-full rounded-md bg-slate-900"
          onLoadedMetadata={(event) => {
            const offset = Number(info.first_seen_offset) || 0
            if (offset > 0) event.currentTarget.currentTime = Math.max(0, offset - 1)
          }}
          src={videoSrc(info.url)}
        />
      ) : (
        <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">
          {info.kind === 'none'
            ? 'Video không còn lưu. Bản ghi của camera chỉ giữ vài giờ; đoạn video lâu dài chỉ có cho biển đọc rõ hoặc có cảnh báo.'
            : 'Không tải được video.'}
        </p>
      )}
      {onRecording && info.kind !== 'media' && info.kind !== 'demo' && (
        <div><Button size="sm" icon="video" onClick={() => onRecording(info.captured_from || track.capturedFrom)}>Mở trong bản ghi</Button></div>
      )}
    </div>
  )
}

/** Keyframes still stored for one track (retention may keep only one), plus its video. */
export function TrackEvidence({ track, onClose, onRecording }) {
  const [frames, setFrames] = useState(null)
  useEffect(() => {
    const urls = []
    let cancelled = false
    resultDetail(track.resultId)
      .then(async (detail) => {
        const loaded = []
        for (const detection of detail.detections) {
          if (!detection.frame_url) continue
          const src = await evidenceUrl(detection.frame_url)
          if (src) { urls.push(src); loaded.push({ id: detection.id, src, bbox: detection.bbox }) }
        }
        if (!cancelled) setFrames(loaded)
      })
      .catch(() => !cancelled && setFrames([]))
    return () => { cancelled = true; urls.forEach((url) => URL.revokeObjectURL(url)) }
  }, [track.resultId])
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={track.text ? `Biển ${track.text}` : 'Không đọc được biển số'}
      description={`${formatClock(track.capturedFrom)} · ${confidenceLabels[track.status] || 'Chưa đánh giá độ tin cậy'}`}
    >
      <div className="flex flex-col gap-4">
        <TrackVideo onRecording={onRecording && ((at) => { onClose(); onRecording(at) })} track={track} />
        {frames === null && <p className="flex items-center gap-2 text-sm text-slate-500"><Spinner size="sm" />Đang tải khung hình…</p>}
        {frames?.length === 0 && <p className="text-sm text-slate-500">Khung hình đã được dọn theo thời hạn lưu; ảnh biển số vẫn còn.</p>}
        {frames?.length > 0 && <div className="grid gap-2 sm:grid-cols-2">{frames.map((frame, index) => <FrameWithBox key={frame.id} frame={frame} index={index} />)}</div>}
      </div>
    </Modal>
  )
}

/** Plates read on the camera, newest first; watched or searched plates stand out. */
export function LiveFeed({ tracks, isHighlighted, emptyText, emptyAction, onRecording }) {
  const [opened, setOpened] = useState(null)
  if (!tracks.length) return <EmptyState compact icon="plate" title={emptyText} action={emptyAction} />
  return (
    <>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-3">
        {tracks.map((track) => {
          const highlighted = isHighlighted(track)
          const confidence = describe(CONFIDENCE_STATUS, track.status)
          return (
            <li key={track.resultId}>
              <button
                type="button"
                onClick={() => setOpened(track)}
                className={cx(
                  'flex w-full flex-col gap-2 rounded-lg border bg-white p-2.5 text-left transition-colors hover:border-slate-400',
                  highlighted ? 'border-amber-400 ring-2 ring-amber-200' : 'border-slate-200',
                )}
              >
                <Crop detectionId={track.cropId} resultId={track.cropId ? null : track.resultId} />
                <span className="flex items-center justify-between gap-2">
                  <PlateBadge plate={track.text} size="sm" />
                  <span className="text-xs text-slate-500 tabular" title={formatClock(track.capturedFrom)}>{track.count ? `${formatNumber(track.count)} lượt` : formatClock(track.capturedFrom)}</span>
                </span>
                <span className="flex flex-wrap gap-1">
                  {track.status && <Badge tone={confidence.tone} dot>{confidence.label}</Badge>}
                  {track.duplicate && <Badge>Trùng</Badge>}
                  {track.alerted && <Badge tone="warning"><MaterialIcon name="bell" className="text-[12px]" />Cảnh báo</Badge>}
                </span>
                {track.lastSeen && <span className="text-xs text-slate-500">Lần cuối {formatRelative(track.lastSeen)}</span>}
              </button>
            </li>
          )
        })}
      </ul>
      {opened && <TrackEvidence onClose={() => setOpened(null)} onRecording={onRecording} track={opened} />}
    </>
  )
}

export default LiveFeed

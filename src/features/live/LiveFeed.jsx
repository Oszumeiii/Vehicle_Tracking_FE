import { useEffect, useState } from 'react'
import { confidenceLabels, evidenceUrl, resultDetail, videoInfo, videoSrc } from '../../api/live.js'
import { MaterialIcon } from '../../components/common/MaterialIcon'
import { CONFIDENCE_STATUS, describe } from '../../lib/labels'
import { formatClock, formatNumber, formatRelative, formatTimecode } from '../../lib/format'
import { changesBadge, changesText } from '../../lib/similar.js'
import { Badge, Button, EmptyState, Modal, PlateBadge, Spinner, ZoomPan, cx } from '../../ui'

/**
 * When a read was seen. A replayed video shows the position in the video ("Video 1:59:56"):
 * its clock is the video's recording time, which reads like the current time but is not.
 */
function whenSeen(track, replay) {
  if (replay && Number.isFinite(track.videoSeconds)) return `Video ${formatTimecode(track.videoSeconds, { tenths: false })}`
  return formatClock(track.capturedFrom)
}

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

/** The plate box as fractions of the frame ([x1, y1, x2, y2]), once the frame's size is known. */
function plateBox(frame, size) {
  if (!frame.bbox || !size) return null
  const [x1, y1, x2, y2] = frame.bbox
  return [x1 / size.width, y1 / size.height, x2 / size.width, y2 / size.height]
}

/** Outline of the plate; its border thins as the picture is zoomed so it stays 2px on screen. */
function PlateOutline({ box, scale = 1 }) {
  if (!box) return null
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute rounded-sm border-solid border-blue-400"
      style={{
        left: `${box[0] * 100}%`, top: `${box[1] * 100}%`, width: `${(box[2] - box[0]) * 100}%`, height: `${(box[3] - box[1]) * 100}%`,
        borderWidth: `${2 / scale}px`,
      }}
    />
  )
}

const naturalSize = (event) => ({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })

/** A whole source frame with the detected plate outlined (bbox in frame pixels); a click zooms in on it. */
function FrameWithBox({ frame, index, onOpen }) {
  const [size, setSize] = useState(null)
  return (
    <button
      type="button"
      onClick={onOpen}
      title="Phóng to khung hình này, căn vào biển số"
      className="group relative block w-full cursor-zoom-in overflow-hidden rounded-md bg-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      style={{ aspectRatio: size ? `${size.width} / ${size.height}` : '16 / 9' }}
    >
      <img alt={`Khung hình ${index + 1}`} loading="lazy" onLoad={(event) => setSize(naturalSize(event))} src={frame.src} className="h-full w-full object-contain" />
      <PlateOutline box={plateBox(frame, size)} />
      <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded bg-slate-900/75 px-1.5 py-0.5 text-xs text-white">
        <MaterialIcon name="zoom_in" className="text-[12px]" />Phóng to
      </span>
    </button>
  )
}

/** One keyframe at full size, starting zoomed in on its plate. */
function ZoomedFrame({ frame, index }) {
  const [size, setSize] = useState(null)
  const box = plateBox(frame, size)
  return (
    <div className="relative w-full overflow-hidden rounded-md bg-slate-900" style={{ aspectRatio: size ? `${size.width} / ${size.height}` : '16 / 9' }}>
      <ZoomPan focus={box} label={`Khung hình ${index + 1}`} arrowPan overlay={(view) => <PlateOutline box={box} scale={view.scale} />}>
        <img alt={`Khung hình ${index + 1}, phóng to`} draggable={false} onLoad={(event) => setSize(naturalSize(event))} src={frame.src} className="h-full w-full select-none object-contain" />
      </ZoomPan>
    </div>
  )
}

/** The zoomed keyframe with the way back to all frames and to its neighbours in the track. */
function FrameZoom({ frames, index, onIndex, onBack }) {
  return (
    <div className="flex flex-col gap-2">
      <ZoomedFrame frame={frames[index]} index={index} key={frames[index].id} />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" icon="grid" onClick={onBack}>Tất cả khung hình</Button>
        {frames.length > 1 && (
          <>
            <Button size="sm" icon="chevron_left" disabled={index === 0} onClick={() => onIndex(index - 1)}>Khung trước</Button>
            <span className="text-sm text-slate-600 tabular">{index + 1}/{frames.length}</span>
            <Button size="sm" iconRight="chevron_right" disabled={index === frames.length - 1} onClick={() => onIndex(index + 1)}>Khung sau</Button>
          </>
        )}
        <p className="min-w-0 flex-1 text-sm text-slate-500">Cuộn chuột hoặc chụm hai ngón để phóng to, kéo để di chuyển, nhấp đúp để phóng to hoặc trở lại.</p>
      </div>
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

/**
 * Keyframes still stored for one track (retention may keep only one), plus its video.
 * onSearch(plate): look for the plate and the ones read with look-alike characters.
 */
export function TrackEvidence({ track, onClose, onRecording, onSearch }) {
  const [frames, setFrames] = useState(null)
  const [zoomed, setZoomed] = useState(null)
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
      size={zoomed === null ? 'lg' : 'xl'}
      title={track.text ? `Biển ${track.text}` : 'Không đọc được biển số'}
      description={`${whenSeen(track, track.replay)}${track.replay && Number.isFinite(track.videoSeconds) ? ` (giờ ghi hình ${formatClock(track.capturedFrom)})` : ''} · ${confidenceLabels[track.status] || 'Chưa đánh giá độ tin cậy'}`}
    >
      <div className="flex flex-col gap-4">
        {onSearch && track.text && zoomed === null && (
          <div className="flex flex-wrap items-center gap-2">
            <Button icon="manage_search" onClick={() => { onClose(); onSearch(track.text) }}>Tìm biển gần giống</Button>
            <span className="text-sm text-slate-500">Xem biển này và các biển chỉ khác ở ký tự dễ nhầm (I/1, B/8…).</span>
          </div>
        )}
        {zoomed !== null && frames?.[zoomed] ? (
          <FrameZoom frames={frames} index={zoomed} onIndex={setZoomed} onBack={() => setZoomed(null)} />
        ) : (
          <>
            <TrackVideo onRecording={onRecording && ((at) => { onClose(); onRecording(at) })} track={track} />
            {frames === null && <p className="flex items-center gap-2 text-sm text-slate-500"><Spinner size="sm" />Đang tải khung hình…</p>}
            {frames?.length === 0 && <p className="text-sm text-slate-500">Khung hình đã được dọn theo thời hạn lưu; ảnh biển số vẫn còn.</p>}
            {frames?.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {frames.map((frame, index) => <FrameWithBox key={frame.id} frame={frame} index={index} onOpen={() => setZoomed(index)} />)}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}

/**
 * Plates read on the camera, newest first; watched or searched plates stand out. matchOf(track):
 * how a read matches the approximate search ({ changes }, see lib/similar.js), for its badge;
 * onSearch(plate) searches a plate from its evidence.
 */
export function LiveFeed({ tracks, isHighlighted, emptyText, emptyAction, onRecording, matchOf, onSearch, replay = false }) {
  const [opened, setOpened] = useState(null)
  if (!tracks.length) return <EmptyState compact icon="plate" title={emptyText} action={emptyAction} />
  return (
    <>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-3">
        {tracks.map((track) => {
          const highlighted = isHighlighted(track)
          const confidence = describe(CONFIDENCE_STATUS, track.status)
          const match = matchOf?.(track)
          return (
            <li key={track.resultId}>
              <button
                type="button"
                onClick={() => setOpened({ ...track, replay })}
                className={cx(
                  'flex w-full flex-col gap-2 rounded-lg border bg-white p-2.5 text-left transition-colors hover:border-slate-400',
                  highlighted ? 'border-amber-400 ring-2 ring-amber-200' : 'border-slate-200',
                )}
              >
                <Crop detectionId={track.cropId} resultId={track.cropId ? null : track.resultId} />
                <span className="flex items-center justify-between gap-2">
                  <PlateBadge plate={track.text} size="sm" />
                  <span className="text-xs text-slate-500 tabular" title={replay ? `Vị trí trong video · giờ ghi hình ${formatClock(track.capturedFrom)}` : formatClock(track.capturedFrom)}>{track.count ? `${formatNumber(track.count)} lượt` : replay && Number.isFinite(track.videoSeconds) ? (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap"><MaterialIcon name="film" className="text-[12px]" />{formatTimecode(track.videoSeconds, { tenths: false })}</span>
                  ) : formatClock(track.capturedFrom)}</span>
                </span>
                <span className="flex flex-wrap gap-1">
                  {track.status && <Badge tone={confidence.tone} dot>{confidence.label}</Badge>}
                  {track.duplicate && <Badge>Trùng</Badge>}
                  {track.alerted && <Badge tone="warning"><MaterialIcon name="bell" className="text-[12px]" />Cảnh báo</Badge>}
                  {match?.changes?.length > 0 && <Badge tone="warning" title={`Gần giống biển đang tìm: ${changesText(match.changes)}`}>{changesBadge(match.changes)}</Badge>}
                </span>
                {track.lastSeen && <span className="text-xs text-slate-500">Lần cuối {formatRelative(track.lastSeen)}</span>}
              </button>
            </li>
          )
        })}
      </ul>
      {opened && <TrackEvidence onClose={() => setOpened(null)} onRecording={onRecording} onSearch={onSearch} track={opened} />}
    </>
  )
}

export default LiveFeed

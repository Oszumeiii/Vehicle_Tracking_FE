import { useEffect, useState } from 'react'
import { confidenceLabels, evidenceUrl, resultDetail, videoInfo, videoSrc } from '../api/live.js'
import { FrameImage } from './ExtractedFrames.jsx'
import Icon from './Icon.jsx'

const time = (value) => (value ? new Date(value).toLocaleTimeString('vi-VN') : '')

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
  return <div className="live-crop">{src ? <img alt="Ảnh cắt biển số" src={src} /> : <Icon name="car" size={18} />}</div>
}

/** The track's video (its clip, or a cut of the camera recording), started where the plate shows up. */
function TrackVideo({ track, onRecording }) {
  const [info, setInfo] = useState(null)
  useEffect(() => {
    let cancelled = false
    videoInfo(track.resultId)
      .then((value) => !cancelled && setInfo(value))
      .catch(() => !cancelled && setInfo({ available: false }))
    return () => {
      cancelled = true
    }
  }, [track.resultId])
  if (!info) return <p className="live-muted">Đang tìm video…</p>
  return (
    <div className="live-video">
      {info.available ? (
        <video
          autoPlay
          controls
          muted
          onLoadedMetadata={(event) => {
            const offset = Number(info.first_seen_offset) || 0
            if (offset > 0) event.currentTarget.currentTime = Math.max(0, offset - 1)
          }}
          src={videoSrc(info.url)}
        />
      ) : (
        <p className="live-muted">{info.kind === 'none' ? 'Video không còn lưu (bản ghi của camera chỉ giữ vài giờ; clip lâu dài chỉ có cho biển đọc rõ hoặc có cảnh báo).' : 'Không tải được video.'}</p>
      )}
      {onRecording && info.kind !== 'media' && info.kind !== 'demo' && (
        <button className="live-button" onClick={() => onRecording(info.captured_from || track.capturedFrom)} type="button">
          <Icon name="video" size={14} />Mở trong bản ghi
        </button>
      )}
    </div>
  )
}

/** Keyframes still stored for one track (retention may keep only one), with the plate outlined. */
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
          if (src) urls.push(src)
          if (src) loaded.push({ id: detection.id, src, bbox: detection.bbox })
        }
        if (!cancelled) setFrames(loaded)
      })
      .catch(() => !cancelled && setFrames([]))
    return () => {
      cancelled = true
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [track.resultId])
  return (
    <div className="live-modal" onClick={onClose} role="presentation">
      <div className="live-modal-body" onClick={(event) => event.stopPropagation()} role="dialog" aria-label={`Bằng chứng ${track.text || ''}`}>
        <div className="live-modal-heading">
          <strong>{track.text || 'Không đọc được'}</strong>
          <span>{time(track.capturedFrom)} · {confidenceLabels[track.status] || track.status}</span>
          <button onClick={onClose} type="button">Đóng</button>
        </div>
        <TrackVideo onRecording={onRecording && ((at) => { onClose(); onRecording(at) })} track={track} />
        {frames === null && <p className="live-muted">Đang tải khung hình…</p>}
        {frames?.length === 0 && <p className="live-muted">Keyframe đã được dọn theo thời hạn lưu; crop vẫn còn.</p>}
        <div className="live-modal-frames">
          {frames?.map((frame, index) => <FrameImage frame={frame} index={index} key={frame.id} />)}
        </div>
      </div>
    </div>
  )
}

/** Plates read on the camera, newest first; watched or searched plates stand out. */
function LiveFeed({ tracks, isHighlighted, emptyText, onRecording }) {
  const [opened, setOpened] = useState(null)
  if (!tracks.length) return <p className="live-empty">{emptyText}</p>
  return (
    <>
      <div className="live-feed">
        {tracks.map((track) => (
          <button
            className={`live-track ${isHighlighted(track) ? 'highlight' : ''} ${track.status}`}
            key={track.resultId}
            onClick={() => setOpened(track)}
            type="button"
          >
            <Crop detectionId={track.cropId} resultId={track.cropId ? null : track.resultId} />
            <span className="live-track-plate">{track.text || '—'}</span>
            <span className="live-track-meta">
              <span>{time(track.capturedFrom)}</span>
              <span className={`live-badge ${track.status}`}>{confidenceLabels[track.status] || track.status}</span>
              {track.duplicate && <span className="live-badge">Trùng</span>}
              {track.alerted && <span className="live-badge alert"><Icon name="bell" size={11} />Cảnh báo</span>}
            </span>
          </button>
        ))}
      </div>
      {opened && <TrackEvidence onClose={() => setOpened(null)} onRecording={onRecording} track={opened} />}
    </>
  )
}

export default LiveFeed

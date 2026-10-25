import { useEffect, useState } from 'react'
import { confidenceLabels, evidenceUrl, resultDetail } from '../api/live.js'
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

/** Keyframes still stored for one track (retention may keep only one), with the plate outlined. */
function TrackEvidence({ track, onClose }) {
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
function LiveFeed({ tracks, isHighlighted, emptyText }) {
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
      {opened && <TrackEvidence onClose={() => setOpened(null)} track={opened} />}
    </>
  )
}

export default LiveFeed

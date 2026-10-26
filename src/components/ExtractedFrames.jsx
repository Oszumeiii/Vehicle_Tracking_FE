import { useState } from 'react'
import Icon from './Icon.jsx'

// Keyframes are whole source frames; outline the detected plate (bbox in frame pixels).
export function FrameImage({ frame, index }) {
  const [size, setSize] = useState(null)
  const box = frame.bbox && size
    ? {
        left: `${(frame.bbox[0] / size.width) * 100}%`,
        top: `${(frame.bbox[1] / size.height) * 100}%`,
        width: `${((frame.bbox[2] - frame.bbox[0]) / size.width) * 100}%`,
        height: `${((frame.bbox[3] - frame.bbox[1]) / size.height) * 100}%`,
      }
    : null
  return (
    <div className="frame-image" style={size ? { aspectRatio: `${size.width} / ${size.height}` } : undefined}>
      <img
        alt={`Frame ${index + 1} từ video`}
        loading="lazy"
        onLoad={(event) => setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
        src={frame.src}
      />
      {box && <span aria-hidden="true" className="plate-box" style={box} />}
    </div>
  )
}

function ExtractedFrames({ frames, licensePlate }) {
  if (!frames.length) {
    return (
      <section className="results-empty" aria-live="polite">
        <span className="results-empty-icon"><Icon name="film" size={23} /></span>
        <strong>Frame trích xuất sẽ hiển thị tại đây</strong>
        <span>Tải video lên và bắt đầu xử lý để xem kết quả.</span>
      </section>
    )
  }

  return (
    <section className="extraction-results" aria-live="polite">
      <div className="results-heading">
        <div><span className="results-eyebrow">KẾT QUẢ TRÍCH XUẤT</span><h2>Frame tìm thấy <span>{frames.length}</span></h2></div>
        <span className="result-plate"><Icon name="car" size={15} />{licensePlate}</span>
      </div>
      <div className="result-grid">
        {frames.map((frame, index) => (
          <article className="result-card" key={frame.id || index}>
            {frame.src ? <FrameImage frame={frame} index={index} /> : <div className="frame-unavailable"><Icon name="film" size={22} /><span>Không có ảnh preview</span></div>}
            <div className="result-card-caption">
              <span><small>FRAME</small><strong>{String(index + 1).padStart(2, '0')}</strong></span>
              <span className="result-time">{frame.timestamp || 'Không có thời gian'}</span>
              {frame.confidence !== null && frame.confidence !== undefined && <span className="result-score" title="Độ tin cậy của detector biển số, không phải độ chính xác OCR">{typeof frame.confidence === 'number' && frame.confidence <= 1 ? `${Math.round(frame.confidence * 100)}%` : `${frame.confidence}%`}</span>}
            </div>
            <div className="result-card-meta">
              {frame.plate && <span className="result-card-plate">{frame.plate}</span>}
              {frame.trackId && <span>Track {frame.trackId}</span>}
              {frame.exact === false && <span className="near-match">Gần khớp</span>}
              {frame.video && <span className="result-video" title={frame.video}>{frame.video}</span>}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export default ExtractedFrames
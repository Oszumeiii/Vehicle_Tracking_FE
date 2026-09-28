import Icon from './Icon.jsx'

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
            {frame.src ? <img src={frame.src} alt={`Frame ${index + 1} từ video`} loading="lazy" /> : <div className="frame-unavailable"><Icon name="film" size={22} /><span>Không có ảnh preview</span></div>}
            <div className="result-card-caption">
              <span><small>FRAME</small><strong>{String(index + 1).padStart(2, '0')}</strong></span>
              <span className="result-time">{frame.timestamp || 'Không có thời gian'}</span>
              {frame.confidence !== null && frame.confidence !== undefined && <span className="result-score">{typeof frame.confidence === 'number' && frame.confidence <= 1 ? `${Math.round(frame.confidence * 100)}%` : `${frame.confidence}%`}</span>}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export default ExtractedFrames
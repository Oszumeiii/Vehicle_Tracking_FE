import { ALL_VIDEOS } from '../api/extractFrames.js'
import Icon from './Icon.jsx'

const dateTime = (value) => (value ? new Date(value).toLocaleString('vi-VN') : '')
const size = (bytes) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`

// Search results already stored in the database: no upload and no model run.
function ProcessedSearch({ isLoading, licensePlate, loggedIn, onExtract, onSourceChange, selectedSource, videos }) {
  const selected = videos.find((v) => v.jobId === selectedSource)
  return (
    <form className="extract-form" onSubmit={onExtract}>
      <div className="processed-source">
        <label htmlFor="processed-video">Video đã xử lý</label>
        <select id="processed-video" onChange={(event) => onSourceChange(event.target.value)} value={selectedSource}>
          <option value={ALL_VIDEOS}>Tất cả video đã xử lý ({videos.length})</option>
          {videos.map((video) => (
            <option key={video.jobId} value={video.jobId}>
              {video.name} · {dateTime(video.finishedAt)}
            </option>
          ))}
        </select>
        <span className="processed-hint">
          {selectedSource === ALL_VIDEOS
            ? 'Tìm biển số khớp chính xác trên lượt xử lý mới nhất của mỗi video.'
            : selected
              ? `${size(selected.sizeBytes)} · ${selected.tracks ?? '?'} track · khớp chính xác hoặc lệch 1 ký tự.`
              : 'Chọn một video.'}
        </span>
        {!videos.length && loggedIn && <span className="processed-hint">Chưa có video nào xử lý xong. Hãy tải video mới lên trước.</span>}
      </div>
      <button className="extract-button" disabled={!loggedIn || !licensePlate.trim() || isLoading || !videos.length} type="submit">
        {isLoading ? <><span className="loading-spinner" />Đang tìm…</> : <><Icon name="search" size={17} />Tìm trong kết quả đã lưu</>}
      </button>
    </form>
  )
}

export default ProcessedSearch

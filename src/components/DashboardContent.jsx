import { stageLabels } from '../api/extractFrames.js'
import ExtractedFrames from './ExtractedFrames.jsx'
import Icon from './Icon.jsx'
import VideoUpload from './VideoUpload.jsx'

function headerStatus(loggedIn, isLoading, stage, requestState) {
  if (!loggedIn) return 'SIGN IN REQUIRED'
  if (isLoading) return (stage || 'running').replaceAll('_', ' ').toUpperCase()
  if (requestState === 'success') return 'COMPLETE'
  if (requestState === 'error') return 'FAILED'
  return 'READY TO UPLOAD'
}

function DashboardContent({ error, frames, isLoading, licensePlate, loggedIn, onExtract, onVideoChange, requestState, stage, summary, videoFile }) {
  return (
    <div className="extract-workspace">
      <header className="extract-header">
        <div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14} /><strong>Trích xuất frame</strong></div>
        <span className="header-status"><i /> {headerStatus(loggedIn, isLoading, stage, requestState)}</span>
      </header>
      <div className="extract-content">
        <section className="extract-intro">
          <div className="extract-kicker"><span>01</span> VIDEO ANALYSIS</div>
          <h1>Video to <span>frames</span></h1>
          <p>Nhập biển số, tải video lên để trích xuất các khung hình có phương tiện cần tìm.</p>
        </section>
        <section className="upload-panel" aria-label="Tải video để trích xuất frame">
          <div className="upload-panel-heading"><div><span className="panel-step">01</span><div><h2>Nguồn video</h2><p>Chọn video cần phân tích</p></div></div><Icon name="film" size={20} /></div>
          <VideoUpload videoFile={videoFile} isLoading={isLoading} licensePlate={licensePlate} loggedIn={loggedIn} onExtract={onExtract} onVideoChange={onVideoChange} stageLabel={stageLabels[stage] || stage} />
          {!loggedIn && <output className="no-matches">Đăng nhập ở thanh bên trái để gửi video lên máy chủ xử lý.</output>}
          {isLoading && <output className="no-matches">Video dài có thể mất nhiều phút; giữ trang này mở trong lúc máy chủ xử lý.</output>}
          {error && <div className="api-error" role="alert"><strong>Không thể xử lý video</strong><span>{error}</span></div>}
          {requestState === 'success' && frames.length === 0 && (
            <output className="no-matches">
              Đã xử lý xong nhưng không có track nào khớp biển số này.
              {summary?.plates.length ? ` Biển số đọc được trong video: ${summary.plates.join(', ')}.` : ' Không đọc được biển số nào trong video.'}
            </output>
          )}
        </section>
        <ExtractedFrames frames={frames} licensePlate={licensePlate} />
      </div>
      <footer className="extract-footer"><span><Icon name="check" size={13} /> Video được gửi bảo mật đến máy chủ xử lý</span><span>SUPPORTED INPUT <b>MP4 · MOV · AVI</b></span></footer>
    </div>
  )
}

export default DashboardContent

import { ALL_VIDEOS, stageLabels } from '../api/extractFrames.js'
import ExtractedFrames from './ExtractedFrames.jsx'
import LabelingWorkspace from './LabelingWorkspace.jsx'
import LiveWorkspace from './LiveWorkspace.jsx'
import Icon from './Icon.jsx'
import ProcessedSearch from './ProcessedSearch.jsx'
import VideoUpload from './VideoUpload.jsx'

function headerStatus(loggedIn, isLoading, stage, requestState) {
  if (!loggedIn) return 'SIGN IN REQUIRED'
  if (isLoading) return (stage || 'running').replaceAll('_', ' ').toUpperCase()
  if (requestState === 'success') return 'COMPLETE'
  if (requestState === 'error') return 'FAILED'
  return 'READY TO UPLOAD'
}

function noMatchMessage(mode, selectedSource, summary) {
  if (mode === 'processed' && selectedSource === ALL_VIDEOS)
    return 'Không có video đã xử lý nào chứa biển số khớp chính xác. Chọn từng video để tìm cả kết quả lệch 1 ký tự.'
  const plates = summary?.plates?.length
    ? ` Biển số đọc được trong video: ${summary.plates.join(', ')}.`
    : ' Không đọc được biển số nào trong video.'
  return `Không có track nào khớp biển số này.${plates}`
}

function DashboardContent(props) {
  const { error, frames, isAdmin, isLoading, licensePlate, loggedIn, mode, onExtract, onModeChange, onSourceChange, onUseStored, onVideoChange, requestState, reusable, selectedSource, stage, summary, videoFile, videos } = props
  const tabs = (
    <div className="source-tabs" role="tablist" aria-label="Nguồn video">
      <button aria-selected={mode === 'upload'} className={mode === 'upload' ? 'active' : ''} disabled={isLoading} onClick={() => onModeChange('upload')} role="tab" type="button"><Icon name="upload" size={14} />Video mới</button>
      <button aria-selected={mode === 'processed'} className={mode === 'processed' ? 'active' : ''} disabled={isLoading} onClick={() => onModeChange('processed')} role="tab" type="button"><Icon name="clock" size={14} />Video đã xử lý{videos.length ? ` (${videos.length})` : ''}</button>
      <button aria-selected={mode === 'live'} className={mode === 'live' ? 'active' : ''} disabled={isLoading} onClick={() => onModeChange('live')} role="tab" type="button"><Icon name="video" size={14} />Camera live</button>
      <button aria-selected={mode === 'labeling'} className={mode === 'labeling' ? 'active' : ''} disabled={isLoading} onClick={() => onModeChange('labeling')} role="tab" type="button"><Icon name="check" size={14} />Gán nhãn</button>
    </div>
  )
  if (mode === 'labeling') {
    return (
      <div className="extract-workspace">
        <header className="extract-header">
          <div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14} /><strong>Gán nhãn độc lập</strong></div>
          <span className="header-status"><i /> {loggedIn ? 'BLIND LABELLING' : 'SIGN IN REQUIRED'}</span>
        </header>
        <div className="live-content">
          {tabs}
          {loggedIn ? <LabelingWorkspace isAdmin={isAdmin} /> : <output className="no-matches">Đăng nhập ở thanh bên trái để gán nhãn.</output>}
        </div>
      </div>
    )
  }
  if (mode === 'live') {
    return (
      <div className="extract-workspace">
        <header className="extract-header">
          <div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14} /><strong>Camera live</strong></div>
          <span className="header-status"><i /> {loggedIn ? 'YOUTUBE LIVE' : 'SIGN IN REQUIRED'}</span>
        </header>
        <div className="live-content">
          {tabs}
          {loggedIn ? <LiveWorkspace licensePlate={licensePlate} /> : <output className="no-matches">Đăng nhập ở thanh bên trái để quản lý camera live.</output>}
        </div>
      </div>
    )
  }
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
          <p>Nhập biển số, tải video lên hoặc tìm lại trong các video đã xử lý để xem khung hình có phương tiện cần tìm.</p>
        </section>
        <section className="upload-panel" aria-label="Nguồn video">
          <div className="upload-panel-heading"><div><span className="panel-step">01</span><div><h2>Nguồn video</h2><p>Video mới hoặc kết quả đã lưu</p></div></div><Icon name="film" size={20} /></div>
          {tabs}
          {mode === 'upload' ? (
            <VideoUpload videoFile={videoFile} isLoading={isLoading} licensePlate={licensePlate} loggedIn={loggedIn} onExtract={onExtract} onVideoChange={onVideoChange} stageLabel={stageLabels[stage] || stage} />
          ) : (
            <ProcessedSearch isLoading={isLoading} licensePlate={licensePlate} loggedIn={loggedIn} onExtract={onExtract} onSourceChange={onSourceChange} selectedSource={selectedSource} videos={videos} />
          )}
          {mode === 'upload' && reusable && !isLoading && (
            <div className="reuse-notice">
              <span>Video này đã được xử lý lúc {new Date(reusable.finishedAt).toLocaleString('vi-VN')}. Tìm trên kết quả đã lưu sẽ không phải xử lý lại.</span>
              <button onClick={() => onUseStored(reusable)} type="button">Dùng kết quả đã lưu</button>
            </div>
          )}
          {!loggedIn && <output className="no-matches">Đăng nhập ở thanh bên trái để gửi video lên máy chủ xử lý.</output>}
          {isLoading && mode === 'upload' && <output className="no-matches">Video dài có thể mất nhiều phút; giữ trang này mở trong lúc máy chủ xử lý.</output>}
          {error && <div className="api-error" role="alert"><strong>Không thể xử lý video</strong><span>{error}</span></div>}
          {requestState === 'success' && frames.length === 0 && <output className="no-matches">{noMatchMessage(mode, selectedSource, summary)}</output>}
        </section>
        <ExtractedFrames frames={frames} licensePlate={licensePlate} />
      </div>
      <footer className="extract-footer"><span><Icon name="check" size={13} /> Video được gửi bảo mật đến máy chủ xử lý</span><span>SUPPORTED INPUT <b>MP4 · MOV · AVI</b></span></footer>
    </div>
  )
}

export default DashboardContent

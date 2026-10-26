import { useRef, useState } from 'react'
import Icon from './Icon.jsx'

// Formats accepted by the backend upload (POST /api/v2/media).
const VIDEO_EXTENSIONS = /.(mp4|mov|avi)$/i

function VideoUpload({ videoFile, isLoading, licensePlate, loggedIn, onExtract, onVideoChange, stageLabel }) {
  const inputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)

  const selectVideo = (file) => {
    if (file && VIDEO_EXTENSIONS.test(file.name)) onVideoChange(file)
  }

  return (
    <form className="extract-form" onSubmit={onExtract}>
      <div
        className={`video-dropzone ${isDragging ? 'dragging' : ''} ${videoFile ? 'has-file' : ''}`}
        onDragEnter={(event) => { event.preventDefault(); setIsDragging(true) }}
        onDragLeave={(event) => { event.preventDefault(); setIsDragging(false) }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          setIsDragging(false)
          selectVideo(event.dataTransfer.files[0])
        }}
      >
        <input ref={inputRef} accept=".mp4,.mov,.avi,video/mp4,video/quicktime,video/x-msvideo" className="video-file-input" onChange={(event) => selectVideo(event.target.files[0])} type="file" />
        <span className="dropzone-icon"><Icon name={videoFile ? 'film' : 'upload'} size={23} /></span>
        {videoFile ? (
          <div className="selected-video"><strong>{videoFile.name}</strong><span>{(videoFile.size / (1024 * 1024)).toFixed(1)} MB · Video đã chọn</span></div>
        ) : (
          <div className="dropzone-copy"><strong>Kéo video vào đây</strong><span>hoặc <button type="button" onClick={() => inputRef.current?.click()}>chọn tệp từ thiết bị</button></span></div>
        )}
        {videoFile && <button className="replace-video" type="button" onClick={() => inputRef.current?.click()}>Đổi video</button>}
        <span className="format-note">MP4, MOV, AVI</span>
      </div>
      <button className="extract-button" disabled={!loggedIn || !videoFile || !licensePlate.trim() || isLoading} type="submit">
        {isLoading ? <><span className="loading-spinner" />{stageLabel || 'Đang xử lý'}…</> : <><Icon name="film" size={17} />Trích xuất frame</>}
      </button>
    </form>
  )
}

export default VideoUpload
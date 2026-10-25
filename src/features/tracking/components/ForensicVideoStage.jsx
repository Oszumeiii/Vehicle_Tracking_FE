import React, { useState, useRef, useEffect, useMemo } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { downloadPlateImage } from '../../../services/apiClient'

function formatTime(seconds) {
  if (isNaN(seconds) || seconds == null || seconds < 0) return '00:00:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  const ms = Math.floor((seconds % 1) * 10)
  const mm = m.toString().padStart(2, '0')
  const ss = s.toString().padStart(2, '0')
  return `${mm}:${ss}.${ms}`
}

/**
 * Forensic Video Stage Container with Real-time AI Overlays & HTML5 Video Playback
 * Supports:
 * 1. Video stream playback
 * 2. Full scene keyframe at exact plate detection time with Spotlight Highlight & Lowlight background
 * 3. Zoomed license plate crop inspection
 */
export function ForensicVideoStage({
  videoRef,
  videoUrl,
  activeSegment,
  isProcessing = false,
  jobStatus = null,
  onUploadClick,
  showGrid = false,
  onCaptureFrame,
  currentTime = 0,
  duration = 0,
  isPlaying = false,
  onTogglePlay,
  onTimeUpdate,
  onLoadedMetadata,
  onCanPlay,
  onPlay,
  onPause,
}) {
  // viewMode: 'video' (phát lại video) | 'scene' (ảnh toàn cảnh lúc cắt) | 'crop' (ảnh phóng to biển số)
  const [viewMode, setViewMode] = useState(videoUrl ? 'video' : 'scene')
  const [isHighlightPlate, setIsHighlightPlate] = useState(true)
  const [lowlightOpacity, setLowlightOpacity] = useState(72)
  const [zoomLevel, setZoomLevel] = useState('fit')
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 })
  const zoomContainerRef = useRef(null)
  const [isPanning, setIsPanning] = useState(false)
  const [panStart, setPanStart] = useState({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 })

  // Auto set view mode when video or active vehicle changes
  useEffect(() => {
    if (videoUrl) {
      setViewMode('video')
    } else if (activeSegment?.fullImage) {
      setViewMode('scene')
    } else {
      setViewMode('crop')
    }
    setZoomLevel('fit')
  }, [videoUrl, activeSegment?.rawId])

  // Reset natural size when switching modes or segments
  useEffect(() => {
    setNaturalSize({ width: 0, height: 0 })
  }, [viewMode, activeSegment?.rawId])

  const activeImage =
    viewMode === 'scene'
      ? activeSegment?.fullImage || activeSegment?.plateImage
      : activeSegment?.plateImage || activeSegment?.fullImage

  // Parse bounding box coordinates [x1, y1, x2, y2]
  const parsedBbox = useMemo(() => {
    const raw = activeSegment?.bbox || activeSegment?.primary_bbox
    if (!raw) return null
    if (Array.isArray(raw) && raw.length >= 4) return raw.map(Number)
    if (typeof raw === 'string') {
      try {
        const p = JSON.parse(raw)
        if (Array.isArray(p) && p.length >= 4) return p.map(Number)
      } catch {}
    }
    return null
  }, [activeSegment?.bbox, activeSegment?.primary_bbox])

  // Calculate percentage coordinates for bounding box overlay
  const boxCoords = useMemo(() => {
    if (!parsedBbox || !naturalSize.width || !naturalSize.height) return null
    const [x1, y1, x2, y2] = parsedBbox
    const left = Math.max(0, (x1 / naturalSize.width) * 100)
    const top = Math.max(0, (y1 / naturalSize.height) * 100)
    const width = Math.min(100 - left, ((x2 - x1) / naturalSize.width) * 100)
    const height = Math.min(100 - top, ((y2 - y1) / naturalSize.height) * 100)
    return { left, top, width, height, rawWidth: Math.round(x2 - x1), rawHeight: Math.round(y2 - y1) }
  }, [parsedBbox, naturalSize])

  const handleImageLoad = (e) => {
    const nw = e.target.naturalWidth || 200
    const nh = e.target.naturalHeight || 60
    setNaturalSize({ width: nw, height: nh })
  }

  const getZoomDimensions = () => {
    if (zoomLevel === 'fit') {
      return {
        maxWidth: '85vw',
        maxHeight: '62vh',
        width: 'auto',
        height: 'auto',
      }
    }
    const mult = typeof zoomLevel === 'number' ? zoomLevel : 1
    const baseW = naturalSize.width > 0 ? naturalSize.width : (viewMode === 'crop' ? 220 : 1280)
    const baseH = naturalSize.height > 0 ? naturalSize.height : (viewMode === 'crop' ? 70 : 720)
    return {
      width: `${Math.round(baseW * mult)}px`,
      height: `${Math.round(baseH * mult)}px`,
      maxWidth: 'none',
      maxHeight: 'none',
    }
  }

  const handleMouseDown = (e) => {
    if (!zoomContainerRef.current) return
    setIsPanning(true)
    setPanStart({
      x: e.clientX,
      y: e.clientY,
      scrollLeft: zoomContainerRef.current.scrollLeft,
      scrollTop: zoomContainerRef.current.scrollTop,
    })
  }

  const handleMouseMove = (e) => {
    if (!isPanning || !zoomContainerRef.current) return
    e.preventDefault()
    const dx = e.clientX - panStart.x
    const dy = e.clientY - panStart.y
    zoomContainerRef.current.scrollLeft = panStart.scrollLeft - dx
    zoomContainerRef.current.scrollTop = panStart.scrollTop - dy
  }

  const handleMouseUp = () => {
    setIsPanning(false)
  }

  const handleWheel = (e) => {
    e.preventDefault()
    const zoomLevels = ['fit', 1, 2, 3, 5, 10]
    const currentIndex = zoomLevels.indexOf(zoomLevel)
    if (e.deltaY < 0) {
      if (currentIndex < zoomLevels.length - 1) {
        setZoomLevel(zoomLevels[currentIndex + 1])
      }
    } else if (e.deltaY > 0) {
      if (currentIndex > 0) {
        setZoomLevel(zoomLevels[currentIndex - 1])
      }
    }
  }

  // 1. Processing HUD
  if (isProcessing) {
    const stageMap = {
      downloading: {
        percent: 15,
        label: 'Tải media từ kho lưu trữ...',
        detail: 'Đang trích xuất file video từ lưu trữ an toàn để đưa vào bộ giải mã phần cứng.',
      },
      detection_tracking: {
        percent: 45,
        label: 'Nhận diện & Bám vết (YOLO11l + BoT-SORT)...',
        detail: 'Hệ thống đang quét từng khung hình, phát hiện biển số và gom vết phương tiện.',
      },
      feature_fusion: {
        percent: 75,
        label: 'Trích xuất đặc trưng & Tổng hợp 5 góc nhìn...',
        detail: 'Lọc 5 ảnh rõ nét nhất theo độ sắc nét, góc nghiêng và biên độ.',
      },
      recognition_ocr: {
        percent: 90,
        label: 'Nhận diện ký tự OCR (SE-ResNet34-C Joint CTC)...',
        detail: 'Mô hình liên kết 5 khung hình đang giải mã chuỗi ký tự biển kiểm soát.',
      },
      complete: {
        percent: 100,
        label: 'Hoàn tất phân tích!',
        detail: 'Dữ liệu biển số, tọa độ và bằng chứng đã sẵn sàng.',
      },
    }

    const currentStageKey = jobStatus?.stage || 'detection_tracking'
    const info = stageMap[currentStageKey] || {
      percent: 30,
      label: 'Đang xử lý phân tích AI...',
      detail: 'Hệ thống nhận diện đang vận hành trên máy chủ.',
    }

    return (
      <div className="relative flex-1 bg-slate-950 flex flex-col items-center justify-center p-8 select-none overflow-hidden">
        <div className="relative flex items-center justify-center mb-6">
          <div className="w-24 h-24 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin" />
          <MaterialIcon name="document_scanner" className="text-4xl text-blue-400 absolute" />
        </div>

        <h3 className="font-headline-sm text-lg font-bold text-white tracking-wide">
          {info.label}
        </h3>

        <p className="text-slate-400 text-sm mt-2 max-w-lg text-center leading-relaxed">
          {info.detail}
        </p>

        {/* Dynamic Progress Bar */}
        <div className="w-full max-w-md mt-6">
          <div className="flex justify-between items-center text-xs text-slate-400 font-mono mb-2">
            <span>Tiến độ nhận diện:</span>
            <span className="text-blue-400 font-bold text-sm">{info.percent}%</span>
          </div>
          <div className="w-full h-3 bg-slate-900 border border-slate-800 rounded-full overflow-hidden p-0.5 shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-400 rounded-full transition-all duration-700 ease-out shadow-lg shadow-blue-500/50"
              style={{ width: `${info.percent}%` }}
            />
          </div>
        </div>

        {/* Telemetry Stage Chips */}
        <div className="mt-5 flex items-center gap-2 flex-wrap justify-center text-xs font-mono">
          <span className="px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
            Giai đoạn: <strong className="text-cyan-400">{jobStatus?.stage || 'queued'}</strong>
          </span>
          <span className="px-3 py-1 rounded-full bg-blue-900/30 border border-blue-700/40 text-blue-300 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
            Trạng thái: <strong>{jobStatus?.status === 'running' ? 'Running' : 'Queued'}</strong>
          </span>
        </div>
      </div>
    )
  }

  // 2. Empty State (No video or segment selected yet)
  if (!activeSegment && !videoUrl) {
    return (
      <div className="relative flex-1 bg-slate-950 flex flex-col items-center justify-center p-8 select-none text-center">
        <div className="w-20 h-20 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-blue-400 mb-4 shadow-inner">
          <MaterialIcon name="videocam" className="text-4xl" />
        </div>
        <h3 className="font-headline-sm text-lg font-bold text-white">
          Sẵn sàng truy vết &amp; Giám sát video biển số xe
        </h3>
        <p className="text-slate-400 text-sm mt-1.5 max-w-md leading-relaxed">
          Chưa có video hoặc phân đoạn nào được kích hoạt. Hãy tải lên video giám sát hoặc chọn từ lịch sử tác vụ để phát lại và định vị xe.
        </p>
        <button
          type="button"
          onClick={onUploadClick}
          className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm transition-all active:scale-95 shadow-lg shadow-blue-600/30 cursor-pointer"
        >
          <MaterialIcon name="upload_file" className="text-lg" />
          <span>Tải lên video giám sát (MP4, MKV, AVI)</span>
        </button>
      </div>
    )
  }

  // 3. Active Presentation Stage
  const isVideoMode = viewMode === 'video' && Boolean(videoUrl)

  return (
    <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden select-none group">
      {/* A. HTML5 Video Player */}
      {isVideoMode ? (
        <div className="relative w-full h-full flex items-center justify-center bg-black">
          <video
            ref={videoRef}
            src={videoUrl}
            playsInline
            preload="auto"
            onClick={onTogglePlay}
            onTimeUpdate={onTimeUpdate}
            onLoadedMetadata={onLoadedMetadata}
            onCanPlay={onCanPlay}
            onPlay={onPlay}
            onPause={onPause}
            className="w-full h-full object-contain cursor-pointer"
          />

          {/* Centered Big Play Overlay Button when paused */}
          {!isPlaying && (
            <button
              type="button"
              onClick={onTogglePlay}
              className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-slate-900/70 hover:bg-blue-600/90 text-white flex items-center justify-center backdrop-blur-xs transition-all shadow-xl active:scale-90 cursor-pointer z-10 border border-white/20"
              title="Phát video"
            >
              <MaterialIcon name="play_arrow" className="text-4xl ml-1" />
            </button>
          )}
        </div>
      ) : activeImage ? (
        /* B. Image View: Scene Keyframe (with Spotlight Highlight / Lowlight) OR License Plate Crop */
        <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#070b13] p-4 overflow-hidden">
          <div
            ref={zoomContainerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            className={`relative w-full flex-1 max-h-[70vh] flex p-6 border border-slate-800 rounded-2xl bg-[#030712] shadow-2xl overflow-auto select-none ${
              isPanning ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div className="m-auto flex flex-col items-center justify-center p-4">
              {/* Image & Bounding Box Wrapper with exact same dimensions */}
              <div className="relative inline-block transition-all duration-150 select-none overflow-hidden rounded-xl shadow-2xl border border-slate-700/80">
                <img
                  src={activeImage}
                  alt={viewMode === 'scene' ? 'Ảnh toàn cảnh thời điểm cắt biển số' : 'Ảnh cắt biển số xe'}
                  draggable={false}
                  onLoad={handleImageLoad}
                  style={{
                    ...getZoomDimensions(),
                    imageRendering: viewMode === 'crop' ? 'pixelated' : 'auto',
                  }}
                  className="block object-contain"
                />

                {/* Bounding Box & Spotlight (Highlight biển số & Lowlight cảnh xung quanh) */}
                {viewMode === 'scene' && boxCoords && (
                  <div
                    style={{
                      left: `${boxCoords.left}%`,
                      top: `${boxCoords.top}%`,
                      width: `${boxCoords.width}%`,
                      height: `${boxCoords.height}%`,
                      boxShadow: isHighlightPlate
                        ? `0 0 0 9999px rgba(0, 0, 0, ${lowlightOpacity / 100}), 0 0 25px #10b981, inset 0 0 15px rgba(16, 185, 129, 0.35)`
                        : '0 0 10px rgba(16, 185, 129, 0.4)',
                    }}
                    className={`absolute rounded transition-all duration-300 pointer-events-auto ${
                      isHighlightPlate
                        ? 'border-2 border-emerald-400 z-10 bg-emerald-400/5'
                        : 'border-2 border-emerald-500/80 hover:bg-emerald-500/10 z-10'
                    }`}
                  >
                    {/* Reticle Corner Brackets */}
                    <div className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-emerald-300" />
                    <div className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-emerald-300" />
                    <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-emerald-300" />
                    <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-emerald-300" />

                    {/* Floating License Plate Badge */}
                    <div className="absolute -top-7 left-0 whitespace-nowrap bg-emerald-600/95 text-white font-mono text-[11px] font-bold px-2 py-0.5 rounded shadow-lg flex items-center gap-1 border border-emerald-400/60 animate-fadeIn pointer-events-none">
                      <MaterialIcon name="filter_center_focus" className="text-xs text-emerald-200" />
                      <span>{activeSegment?.plate || 'Biển số'}</span>
                      {activeSegment?.detectionScore && (
                        <span className="text-emerald-200 text-[10px]">
                          ({Math.round(activeSegment.detectionScore * 100)}%)
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Quick Info & Zoom Controls Bar */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 bg-slate-900/90 border border-slate-700/80 px-4 py-2 rounded-xl text-white font-mono text-xs shadow-xl z-20">
            <span className="text-slate-400">Chế độ xem:</span>
            <span className="font-bold text-cyan-400 text-xs">
              {viewMode === 'scene' ? '📸 Toàn cảnh lúc cắt' : '🔍 Phóng to biển số'}
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-400">Biển số:</span>
            <span className="font-bold text-amber-400 text-sm tracking-wider">{activeSegment?.plate || '---'}</span>
            <span className="text-slate-600">|</span>
            <span className="text-blue-400 font-semibold">
              Thu phóng: {zoomLevel === 'fit' ? 'Vừa khung' : `${zoomLevel}x`}
            </span>

            {/* In Scene Mode: Highlight / Lowlight Quick Switch */}
            {viewMode === 'scene' && (
              <>
                <span className="text-slate-600">|</span>
                <button
                  type="button"
                  onClick={() => setIsHighlightPlate((prev) => !prev)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    isHighlightPlate
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/60 shadow-xs'
                      : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
                  }`}
                  title={isHighlightPlate ? 'Tắt làm mờ ngoại cảnh' : 'Bật làm mờ ngoại cảnh (Lowlight) & Highlight biển số'}
                >
                  <MaterialIcon
                    name={isHighlightPlate ? 'highlight' : 'lightbulb'}
                    className={`text-xs ${isHighlightPlate ? 'text-emerald-400' : 'text-slate-400'}`}
                  />
                  <span>{isHighlightPlate ? 'Highlight: BẬT (72% Lowlight)' : 'Highlight: TẮT'}</span>
                </button>
              </>
            )}

            {/* Zoom presets & controls */}
            <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded-lg border border-slate-700">
              <button
                type="button"
                onClick={() => {
                  const list = ['fit', 1, 2, 3, 5, 10]
                  const idx = list.indexOf(zoomLevel)
                  if (idx > 0) setZoomLevel(list[idx - 1])
                }}
                className="px-1.5 py-1 text-slate-400 hover:text-white hover:bg-slate-700 rounded cursor-pointer"
                title="Thu nhỏ"
              >
                <MaterialIcon name="remove" className="text-xs" />
              </button>

              {[
                { id: 'fit', label: 'Vừa' },
                { id: 1, label: '1x' },
                { id: 2, label: '2x' },
                { id: 3, label: '3x' },
                { id: 5, label: '5x' },
                { id: 10, label: '10x' },
              ].map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setZoomLevel(lvl.id)}
                  className={`px-2 py-1 text-xs font-bold rounded transition-colors cursor-pointer ${
                    zoomLevel === lvl.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  const list = ['fit', 1, 2, 3, 5, 10]
                  const idx = list.indexOf(zoomLevel)
                  if (idx < list.length - 1) setZoomLevel(list[idx + 1])
                }}
                className="px-1.5 py-1 text-slate-400 hover:text-white hover:bg-slate-700 rounded cursor-pointer"
                title="Phóng to"
              >
                <MaterialIcon name="add" className="text-xs" />
              </button>
            </div>

            {/* Download Button */}
            <button
              type="button"
              onClick={() => {
                if (viewMode === 'scene') {
                  downloadPlateImage(
                    activeSegment?.fullImage || activeImage,
                    `${activeSegment?.plate || 'plate'}_toan_canh`
                  )
                } else {
                  downloadPlateImage(
                    activeSegment?.plateImage || activeImage,
                    activeSegment?.plate
                  )
                }
              }}
              className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer shadow-xs"
              title={viewMode === 'scene' ? 'Tải ảnh toàn cảnh thời điểm phát hiện' : 'Tải ảnh cắt biển số xe'}
            >
              <MaterialIcon name="download" className="text-sm" />
              <span>{viewMode === 'scene' ? 'Tải toàn cảnh' : 'Tải biển số'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="text-slate-500 text-sm flex flex-col items-center gap-2">
          <MaterialIcon name="image_not_supported" className="text-3xl" />
          <span>Không có luồng video hoặc hình ảnh xem trước</span>
        </div>
      )}

      {/* Grid Overlay if Enabled */}
      {showGrid && (
        <div
          className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(to_right,#38bdf8_1px,transparent_1px),linear-gradient(to_bottom,#38bdf8_1px,transparent_1px)] bg-[size:48px_48px]"
          aria-hidden="true"
        />
      )}

      {/* Top Status Bar HUD on Video */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-20">
        <div className="flex items-center gap-2 bg-[#0F172A]/85 backdrop-blur-sm text-white px-3 py-1.5 rounded-lg border border-slate-700/60 shadow">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-mono text-xs font-semibold">
            {activeSegment?.title || 'Phát lại video giám sát'}
          </span>
          <span className="text-slate-400">|</span>
          <span className="font-mono text-xs text-cyan-400 font-bold" title="Thời gian hiện tại trong video">
            ⏱ {formatTime(currentTime)}
          </span>
          {activeSegment?.startSeconds !== undefined && (
            <>
              <span className="text-slate-400">|</span>
              <span className="font-mono text-xs text-emerald-400 font-semibold" title="Thời điểm xe xuất hiện trong video">
                Xe xuất hiện: {activeSegment.timeRange || formatTime(activeSegment.startSeconds)}
              </span>
            </>
          )}
          <span className="bg-blue-600/80 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded">
            {activeSegment?.frame || 'Frame'}
          </span>
        </div>

        {/* Video Rapid Actions: Mode Switchers & Spotlight Controls */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {/* Mode Switcher Buttons */}
          <div className="flex items-center gap-1 bg-[#0F172A]/90 p-0.5 rounded-lg border border-slate-700/80 shadow">
            {videoUrl && (
              <button
                type="button"
                onClick={() => setViewMode('video')}
                className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md transition-colors cursor-pointer font-semibold ${
                  viewMode === 'video'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="Xem video phát lại"
              >
                <MaterialIcon name="videocam" className="text-sm text-blue-400" />
                <span>Xem video</span>
              </button>
            )}

            {activeSegment?.fullImage && (
              <button
                type="button"
                onClick={() => {
                  setViewMode('scene')
                  setZoomLevel('fit')
                }}
                className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md transition-colors cursor-pointer font-semibold ${
                  viewMode === 'scene'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="Xem ảnh toàn cảnh tại thời điểm phát hiện cắt biển số"
              >
                <MaterialIcon name="crop_original" className="text-sm text-emerald-400" />
                <span>Ảnh lúc cắt</span>
              </button>
            )}

            {activeSegment?.plateImage && (
              <button
                type="button"
                onClick={() => {
                  setViewMode('crop')
                  setZoomLevel('fit')
                }}
                className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md transition-colors cursor-pointer font-semibold ${
                  viewMode === 'crop'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="Phóng to ảnh cắt biển số xe"
              >
                <MaterialIcon name="center_focus_strong" className="text-sm text-amber-400" />
                <span>Cắt biển số</span>
              </button>
            )}
          </div>

          {/* Highlight / Lowlight Toggle (Scene mode only) */}
          {viewMode === 'scene' && (
            <button
              type="button"
              onClick={() => setIsHighlightPlate((prev) => !prev)}
              className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border transition-colors shadow cursor-pointer font-semibold ${
                isHighlightPlate
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400 shadow-emerald-500/10'
                  : 'bg-[#0F172A]/85 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
              title={isHighlightPlate ? 'Tắt chế độ làm mờ ngoại cảnh' : 'Bật Highlight biển số & Lowlight cảnh xung quanh'}
            >
              <MaterialIcon
                name={isHighlightPlate ? 'highlight' : 'lightbulb'}
                className={`text-[15px] ${isHighlightPlate ? 'text-emerald-400 animate-pulse' : 'text-slate-400'}`}
              />
              <span className="hidden sm:inline">
                {isHighlightPlate ? 'Highlight: BẬT' : 'Highlight: TẮT'}
              </span>
            </button>
          )}

          {/* Zoom Buttons in Header (When zoomed or viewing image) */}
          {!isVideoMode && (
            <div className="flex items-center gap-0.5 bg-[#0F172A]/85 border border-slate-700/60 p-0.5 rounded-lg shadow">
              {[
                { id: 'fit', label: 'Vừa' },
                { id: 1, label: '1x' },
                { id: 2, label: '2x' },
                { id: 3, label: '3x' },
                { id: 5, label: '5x' },
                { id: 10, label: '10x' },
              ].map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setZoomLevel(lvl.id)}
                  className={`px-1.5 py-1 text-xs font-mono font-bold rounded transition-colors cursor-pointer ${
                    zoomLevel === lvl.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          )}

          {/* Download Button */}
          {activeImage && (
            <button
              type="button"
              onClick={() => {
                if (viewMode === 'scene') {
                  downloadPlateImage(
                    activeSegment?.fullImage || activeImage,
                    `${activeSegment?.plate || 'plate'}_toan_canh`
                  )
                } else {
                  downloadPlateImage(
                    activeSegment?.plateImage || activeImage,
                    activeSegment?.plate
                  )
                }
              }}
              className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-emerald-500 transition-colors shadow cursor-pointer"
              title={viewMode === 'scene' ? 'Tải ảnh toàn cảnh thời điểm cắt' : 'Tải ảnh biển số xe về máy'}
            >
              <MaterialIcon name="download" className="text-[16px]" />
              <span className="hidden sm:inline">{viewMode === 'scene' ? 'Tải toàn cảnh' : 'Tải biển số'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Picture-in-Picture (PiP) Floating Plate Thumbnail when playing video */}
      {videoUrl && isVideoMode && activeSegment?.plateImage && (
        <div
          onClick={() => {
            setViewMode('scene')
            setZoomLevel('fit')
          }}
          className="absolute bottom-12 right-4 bg-slate-900/90 hover:bg-slate-900 border border-slate-700/80 hover:border-emerald-500 rounded-lg p-2 shadow-xl flex flex-col items-center gap-1 cursor-pointer transition-all hover:scale-105 z-20 group"
          title="Nhấp để xem ảnh toàn cảnh lúc cắt biển số"
        >
          <div className="flex items-center justify-between w-full text-[10px] text-slate-400 font-mono">
            <span className="text-emerald-400 font-semibold">Xem ảnh lúc cắt</span>
            <MaterialIcon name="open_in_full" className="text-[12px] text-emerald-400 group-hover:text-emerald-300" />
          </div>
          <img
            src={activeSegment.plateImage}
            alt="Biển số nét nhất"
            className="h-10 w-24 object-contain rounded bg-black/60 border border-slate-800"
          />
          <span className="font-mono text-xs font-bold text-white tracking-wider">
            {activeSegment.plate || '---'}
          </span>
        </div>
      )}

      {/* License Plate HUD Overlay */}
      {activeSegment && (
        <div className="absolute bottom-12 left-4 bg-slate-900/90 border border-emerald-500/80 px-3 py-1.5 rounded-lg shadow-lg flex items-center gap-2 pointer-events-none z-20">
          <MaterialIcon name="verified" className="text-emerald-400 text-base" />
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">
              {activeSegment.tag || 'Biển kiểm soát'}
            </span>
            <span className="font-mono text-sm font-bold text-white tracking-widest">
              {activeSegment.plate || '---'}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

export default ForensicVideoStage

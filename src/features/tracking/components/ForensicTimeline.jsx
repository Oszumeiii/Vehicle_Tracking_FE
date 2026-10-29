import React, { useRef, useState, useEffect } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Format seconds into mm:ss.d or hh:mm:ss
 */
function formatTime(seconds) {
  if (isNaN(seconds) || seconds == null || seconds < 0) return '00:00:00'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  const ms = Math.floor((seconds % 1) * 10)
  const mm = m.toString().padStart(2, '0')
  const ss = s.toString().padStart(2, '0')
  if (h > 0) {
    const hh = h.toString().padStart(2, '0')
    return `${hh}:${mm}:${ss}`
  }
  return `00:${mm}:${ss}.${ms}`
}

/**
 * Forensic Smart Timeline & Multi-Segment Interactive Video Scrubber
 */
export function ForensicTimeline({
  segments = [],
  activeSegmentId = 1,
  onSelectSegment,
  showGrid,
  onToggleGrid,
  // Video playback & scrubber integration
  currentTime = 0,
  duration = 0,
  isPlaying = false,
  playbackSpeed = '1.0x',
  isMuted = false,
  onSeek,
  onTogglePlay,
  onChangeSpeed,
  onToggleMute,
}) {
  const trackRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)

  const activeSegment =
    segments.find((s) => s.id === activeSegmentId) || (segments.length > 0 ? segments[0] : null)

  const handleNextSegment = () => {
    if (!segments || segments.length === 0) return
    const currentIndex = segments.findIndex((s) => s.id === activeSegmentId)
    const nextIndex = (currentIndex + 1) % segments.length
    if (onSelectSegment) {
      onSelectSegment(segments[nextIndex])
    }
  }

  const handleToggleSpeed = () => {
    const speeds = ['1.0x', '1.5x', '2.0x', '0.5x']
    const nextSpeed = speeds[(speeds.indexOf(playbackSpeed) + 1) % speeds.length]
    if (onChangeSpeed) {
      onChangeSpeed(nextSpeed)
    }
  }

  // Handle click on Scrubber Track
  const handleSeekFromEvent = (clientX) => {
    if (!trackRef.current || !duration || duration <= 0) return
    const rect = trackRef.current.getBoundingClientRect()
    const pos = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const seekTime = pos * duration
    if (onSeek) onSeek(seekTime)
  }

  const handleTrackMouseDown = (e) => {
    setIsDragging(true)
    handleSeekFromEvent(e.clientX)
  }

  useEffect(() => {
    if (!isDragging) return
    const handleMouseMove = (e) => {
      handleSeekFromEvent(e.clientX)
    }
    const handleMouseUp = () => {
      setIsDragging(false)
    }
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, duration])

  // Playhead needle percentage based on actual video currentTime
  const playheadPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0

  return (
    <div className="tracking-timeline shrink-0 bg-surface-container-lowest border-t border-outline-variant p-space-md flex flex-col gap-space-sm select-none">
      {/* Timeline Header: Timecodes & Labels */}
      <div className="flex flex-wrap gap-3 items-center justify-between text-secondary font-mono text-code-sm">
        {/* Left: Current Video Time vs Total */}
        <div className="flex items-center gap-space-sm">
          <span className="font-semibold text-primary">Toàn bộ video:</span>
          <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            {formatTime(currentTime)}
          </span>
          <span className="text-slate-400">/</span>
          <span className="text-slate-600">
            {duration > 0 ? formatTime(duration) : '--:--:--'}
          </span>
        </div>

        {/* Center: Match Legend */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1 text-[11px]">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
            Khớp cao (&gt;90%)
          </span>
          <span className="flex items-center gap-1 text-[11px]">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
            Khớp trung bình (80-89%)
          </span>
          <span className="flex items-center gap-1 text-[11px]">
            <span className="w-2 h-2 rounded-full bg-orange-600 inline-block ring-1 ring-white" />
            Keyframe nét nhất
          </span>
        </div>

        {/* Right: Target Vehicle Segment Timing */}
        <div className="flex items-center gap-space-sm text-xs">
          <span>Thời điểm xe xuất hiện:</span>
          <span className="font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            {activeSegment ? (activeSegment.timeRange || activeSegment.timecode || `${activeSegment.startSeconds?.toFixed(1)}s`) : '--:--:--'}
          </span>
        </div>
      </div>

      {/* Multi-Segment Interactive Scrubber Bar */}
      <div
        ref={trackRef}
        onMouseDown={handleTrackMouseDown}
        className="relative w-full h-11 bg-surface-container-low border border-outline-variant rounded-md flex items-center px-1 overflow-hidden cursor-pointer group"
      >
        {/* Minute Tick Marks Ruler */}
        <div className="absolute inset-0 flex justify-between px-2 items-end pb-1 pointer-events-none opacity-40">
          {[...Array(25)].map((_, i) => (
            <div
              key={i}
              className={`w-[1px] bg-outline ${
                i % 4 === 0 ? 'h-3 bg-slate-400' : i % 2 === 0 ? 'h-2' : 'h-1.5'
              }`}
            />
          ))}
        </div>

        {/* Base Scrubber Track */}
        <div className="w-full h-2.5 bg-slate-200 rounded relative">
          {/* Progress bar up to current playhead */}
          <div
            style={{ width: `${playheadPercent}%` }}
            className="absolute top-0 bottom-0 left-0 bg-blue-500/30 rounded-l transition-none pointer-events-none"
          />

          {segments.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center text-[10px] text-slate-400 font-sans pointer-events-none">
              Chưa có phân đoạn video nào
            </div>
          ) : (
            segments.map((seg) => {
              const isSegActive = seg.id === activeSegmentId
              const isVerified =
                seg.reviewStatus === 'confirmed' || seg.reviewStatus === 'corrected'
              const isReadable = seg.machineStatus === 'readable'

              return (
                <div
                  key={seg.id}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (onSelectSegment) onSelectSegment(seg)
                  }}
                  style={{
                    left: `${seg.timelineLeft || 0}%`,
                    width: `${seg.timelineWidth || 4}%`,
                  }}
                  className={`absolute h-full rounded flex items-center justify-center transition-all cursor-pointer ${
                    isVerified
                      ? 'bg-emerald-500'
                      : isReadable
                      ? 'bg-blue-500'
                      : 'bg-amber-500'
                  } ${
                    isSegActive
                      ? 'ring-2 ring-emerald-400 z-10 scale-y-125'
                      : 'ring-1 ring-slate-300 opacity-90 hover:opacity-100 hover:scale-y-110'
                  }`}
                  title={`Đoạn #${seg.id}: ${seg.plate} (Xuất hiện lúc: ${seg.timeRange || seg.timecode || `${seg.startSeconds?.toFixed(1)}s`})`}
                >
                  <span
                    className={`absolute -top-5 text-[10px] font-bold px-1 rounded shadow text-white pointer-events-none whitespace-nowrap ${
                      isVerified
                        ? 'bg-emerald-600'
                        : isReadable
                        ? 'bg-blue-600'
                        : 'bg-amber-600'
                    }`}
                  >
                    #{seg.id}
                  </span>

                  {/* Keyframe Marker Dot */}
                  <span
                    className={`w-2.5 h-2.5 bg-white border-2 rounded-full z-10 shadow ${
                      isVerified
                        ? 'border-emerald-600'
                        : isReadable
                        ? 'border-blue-600'
                        : 'border-orange-600'
                    }`}
                  />
                </div>
              )
            })
          )}

          {/* Current Real-time Playhead Scrubber Needle */}
          <div
            style={{ left: `${playheadPercent}%` }}
            className="absolute -top-3 bottom-0 w-[2px] h-8 bg-blue-600 z-20 flex flex-col items-center pointer-events-none transition-none"
          >
            <div className="w-3.5 h-3.5 bg-blue-600 border-2 border-white rounded-full shadow -mt-1 cursor-grab active:cursor-grabbing pointer-events-auto" />
            <div className="absolute -bottom-6 bg-slate-900 text-white font-mono text-code-tabular text-[10px] px-1 py-0.5 rounded shadow whitespace-nowrap">
              {formatTime(currentTime)}
            </div>
          </div>
        </div>
      </div>

      {/* Video Transport Control Deck */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-space-xs">
          {/* Backward 5s */}
          <button
            type="button"
            disabled={!duration && !activeSegment}
            onClick={() => onSeek && onSeek(Math.max(0, currentTime - 5))}
            className="w-8 h-8 rounded border border-outline-variant hover:bg-surface-container text-secondary hover:text-on-surface flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
            title="Tua lùi 5 giây"
          >
            <MaterialIcon name="replay_5" className="text-[18px]" />
          </button>

          {/* Play / Pause */}
          <button
            type="button"
            onClick={onTogglePlay}
            className="w-9 h-9 rounded-lg bg-primary hover:bg-blue-700 text-white flex items-center justify-center shadow-sm active:scale-95 transition-transform cursor-pointer"
            title={isPlaying ? 'Tạm dừng video' : 'Tiếp tục phát'}
          >
            <MaterialIcon name={isPlaying ? 'pause' : 'play_arrow'} className="text-[20px]" />
          </button>

          {/* Forward 5s */}
          <button
            type="button"
            disabled={!duration && !activeSegment}
            onClick={() => onSeek && onSeek(Math.min(duration || 9999, currentTime + 5))}
            className="w-8 h-8 rounded border border-outline-variant hover:bg-surface-container text-secondary hover:text-on-surface flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
            title="Tua tới 5 giây"
          >
            <MaterialIcon name="forward_5" className="text-[18px]" />
          </button>

          {/* Jump to Next Segment Button */}
          <button
            type="button"
            disabled={segments.length <= 1}
            onClick={handleNextSegment}
            className="ml-2 flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant bg-white hover:bg-surface-container text-primary font-label-md text-label-md transition-colors disabled:opacity-40 cursor-pointer shadow-xs"
            title="Chiếu đến đoạn xe tiếp theo"
          >
            <span>
              Đoạn tiếp theo {segments.length > 0 ? `(#${((activeSegmentId % segments.length) + 1)})` : ''}
            </span>
            <MaterialIcon name="skip_next" className="text-[16px]" />
          </button>
        </div>

        {/* Video Audio, Playback Rate & View Controls */}
        <div className="flex items-center gap-space-sm text-secondary">
          {/* Playback Rate Pill */}
          <button
            type="button"
            onClick={handleToggleSpeed}
            className="flex items-center border border-outline-variant rounded bg-white px-2 py-1 gap-1 text-[11px] font-mono font-semibold hover:bg-slate-50 transition-colors cursor-pointer shadow-xs"
            title="Tốc độ phát lại"
          >
            <MaterialIcon name="speed" className="text-[14px]" />
            <span>{playbackSpeed}</span>
          </button>

          {/* Mute / Unmute */}
          <button
            type="button"
            onClick={onToggleMute}
            className="p-1.5 rounded hover:bg-surface-container hover:text-on-surface transition-colors cursor-pointer"
            title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            <MaterialIcon name={isMuted ? 'volume_off' : 'volume_up'} className="text-[18px]" />
          </button>

          {/* Grid Overlay */}
          <button
            type="button"
            onClick={onToggleGrid}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              showGrid
                ? 'bg-blue-100 text-blue-700'
                : 'hover:bg-surface-container hover:text-on-surface'
            }`}
            title="Lưới phân tích (Grid Overlay)"
          >
            <MaterialIcon name="grid_4x4" className="text-[18px]" />
          </button>

          {/* Fullscreen */}
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen?.()
              } else {
                document.documentElement.requestFullscreen?.()
              }
            }}
            className="p-1.5 rounded hover:bg-surface-container hover:text-on-surface transition-colors cursor-pointer"
            title="Toàn màn hình"
          >
            <MaterialIcon name="fullscreen" className="text-[18px]" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default ForensicTimeline

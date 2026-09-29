import React, { useState } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Forensic Smart Timeline & Multi-Segment Interactive Scrubber
 */
export function ForensicTimeline({
  segments = [],
  activeSegmentId = 1,
  onSelectSegment,
  showGrid,
  onToggleGrid,
}) {
  const [isPlaying, setIsPlaying] = useState(true)
  const [playbackSpeed, setPlaybackSpeed] = useState('1.0x')
  const [isMuted, setIsMuted] = useState(false)

  const activeSegment = segments.find((s) => s.id === activeSegmentId) || segments[0]

  const handleNextSegment = () => {
    const currentIndex = segments.findIndex((s) => s.id === activeSegmentId)
    const nextIndex = (currentIndex + 1) % segments.length
    onSelectSegment(segments[nextIndex])
  }

  const handleToggleSpeed = () => {
    const speeds = ['1.0x', '1.5x', '2.0x', '0.5x']
    const nextSpeed = speeds[(speeds.indexOf(playbackSpeed) + 1) % speeds.length]
    setPlaybackSpeed(nextSpeed)
  }

  return (
    <div className="bg-surface-container-lowest border-t border-outline-variant p-space-md flex flex-col gap-space-sm select-none">
      {/* Timeline Header: Timecodes & Labels */}
      <div className="flex items-center justify-between text-secondary font-mono text-code-sm">
        <div className="flex items-center gap-space-sm">
          <span className="font-semibold text-primary">Toàn bộ video:</span>
          <span>00:00:00</span>
        </div>

        <div className="flex items-center gap-3">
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

        <div className="flex items-center gap-space-sm">
          <span>Tổng thời lượng:</span>
          <span className="font-semibold text-on-surface">01:30:00</span>
        </div>
      </div>

      {/* Multi-Segment Interactive Scrubber Bar */}
      <div className="relative w-full h-11 bg-surface-container-low border border-outline-variant rounded-md flex items-center px-1 overflow-hidden cursor-pointer group">
        {/* Minute Tick Marks Ruler */}
        <div className="absolute inset-0 flex justify-between px-2 items-end pb-1 pointer-events-none opacity-40">
          {[...Array(17)].map((_, i) => (
            <div
              key={i}
              className={`w-[1px] bg-outline ${
                i % 4 === 0 ? 'h-2.5' : i % 2 === 0 ? 'h-2' : 'h-1.5'
              }`}
            />
          ))}
        </div>

        {/* Base Scrubber Track */}
        <div className="w-full h-2 bg-slate-200 rounded relative">
          {/* Detected Segments */}
          {segments.map((seg) => {
            const isSegActive = seg.id === activeSegmentId
            const isHighConfidence = seg.confidence >= 90

            return (
              <div
                key={seg.id}
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectSegment(seg)
                }}
                style={{
                  left: `${seg.timelineLeft}%`,
                  width: `${seg.timelineWidth}%`,
                }}
                className={`absolute h-full rounded flex items-center justify-center transition-all ${
                  isHighConfidence ? 'bg-emerald-500' : 'bg-amber-500'
                } ${
                  isSegActive
                    ? 'ring-2 ring-emerald-400 z-10'
                    : 'ring-1 ring-slate-300 opacity-90 hover:opacity-100'
                }`}
                title={`Đoạn #${seg.id}: ${seg.timeRange} (${seg.confidenceLabel})`}
              >
                <span
                  className={`absolute -top-5 text-[10px] font-bold px-1 rounded shadow text-white ${
                    isHighConfidence ? 'bg-emerald-600' : 'bg-amber-600'
                  }`}
                >
                  #{seg.id}
                </span>

                {/* Keyframe Marker Dot */}
                <span
                  className={`w-2.5 h-2.5 bg-white border-2 rounded-full z-10 shadow ${
                    isHighConfidence ? 'border-emerald-600' : 'border-orange-600'
                  }`}
                />
              </div>
            )
          })}

          {/* Current Playhead Scrubber Needle */}
          <div
            style={{ left: `${activeSegment?.timelinePercent || 14.2}%` }}
            className="absolute -top-3 bottom-0 w-[2px] h-8 bg-blue-600 z-20 flex flex-col items-center transition-all duration-300"
          >
            <div className="w-3.5 h-3.5 bg-blue-600 border-2 border-white rounded-full shadow -mt-1 cursor-grab active:cursor-grabbing" />
            <div className="absolute -bottom-6 bg-slate-900 text-white font-mono text-code-tabular text-[10px] px-1 py-0.5 rounded shadow whitespace-nowrap">
              {activeSegment?.timecode || '00:12:48'}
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
            onClick={() => alert('Tua lại 5 giây')}
            className="w-8 h-8 rounded border border-outline-variant hover:bg-surface-container text-secondary hover:text-on-surface flex items-center justify-center transition-colors"
            title="Tua lại 5s"
          >
            <MaterialIcon name="replay_5" className="text-[18px]" />
          </button>

          {/* Play / Pause */}
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="w-9 h-9 rounded-lg bg-primary hover:bg-primary-container text-white flex items-center justify-center shadow-sm active:scale-95 transition-transform"
            title={isPlaying ? 'Tạm dừng video' : 'Tiếp tục phát'}
          >
            <MaterialIcon name={isPlaying ? 'pause' : 'play_arrow'} className="text-[20px]" />
          </button>

          {/* Forward 5s */}
          <button
            type="button"
            onClick={() => alert('Tua tới 5 giây')}
            className="w-8 h-8 rounded border border-outline-variant hover:bg-surface-container text-secondary hover:text-on-surface flex items-center justify-center transition-colors"
            title="Tua tới 5s"
          >
            <MaterialIcon name="forward_5" className="text-[18px]" />
          </button>

          {/* Jump to Next Segment Button */}
          <button
            type="button"
            onClick={handleNextSegment}
            className="ml-2 flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant bg-white hover:bg-surface-container text-primary font-label-md text-label-md transition-colors"
            title="Chuyển sang đoạn tiếp theo"
          >
            <span>Đoạn tiếp theo (#{((activeSegmentId % segments.length) + 1)})</span>
            <MaterialIcon name="skip_next" className="text-[16px]" />
          </button>
        </div>

        {/* Video Audio, Playback Rate & View Controls */}
        <div className="flex items-center gap-space-sm text-secondary">
          {/* Playback Rate Pill */}
          <button
            type="button"
            onClick={handleToggleSpeed}
            className="flex items-center border border-outline-variant rounded bg-white px-2 py-1 gap-1 text-[11px] font-mono font-semibold hover:bg-slate-50 transition-colors"
            title="Tốc độ phát lại"
          >
            <MaterialIcon name="speed" className="text-[14px]" />
            <span>{playbackSpeed}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMuted((prev) => !prev)}
            className="p-1.5 rounded hover:bg-surface-container hover:text-on-surface transition-colors"
            title={isMuted ? 'Bật âm thanh hiện trường' : 'Tắt âm thanh hiện trường'}
          >
            <MaterialIcon name={isMuted ? 'volume_off' : 'volume_up'} className="text-[18px]" />
          </button>

          <button
            type="button"
            onClick={onToggleGrid}
            className={`p-1.5 rounded transition-colors ${
              showGrid
                ? 'bg-blue-100 text-blue-700'
                : 'hover:bg-surface-container hover:text-on-surface'
            }`}
            title="Lưới phân tích (Grid Overlay)"
          >
            <MaterialIcon name="grid_4x4" className="text-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen?.()
              } else {
                document.documentElement.requestFullscreen?.()
              }
            }}
            className="p-1.5 rounded hover:bg-surface-container hover:text-on-surface transition-colors"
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

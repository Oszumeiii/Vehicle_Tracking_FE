import { useRef } from 'react'
import { formatTimecode } from '../../lib/format'
import { IconButton, Select, cx } from '../../ui'

const RATES = [0.5, 1, 1.5, 2]

/**
 * Transport controls and a timeline whose marks are the appearances found; click a mark to jump to it.
 * The track is a slider: ←/→ move 5 s, Home/End jump to the ends.
 */
export function PlayerBar({ player, controls, segments, activeId, onSelect }) {
  const track = useRef(null)
  const dragging = useRef(false)
  const duration = player.duration || Math.max(0, ...segments.map((segment) => segment.endSeconds)) || 0
  const percent = (seconds) => (duration > 0 ? Math.min(100, Math.max(0, (seconds / duration) * 100)) : 0)
  const seekAt = (clientX) => {
    const rect = track.current?.getBoundingClientRect()
    if (!rect || !duration) return
    controls.seek(Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * duration)
  }

  return (
    <div className="shrink-0 border-t border-slate-200 bg-white px-3 pb-2 pt-3">
      <div
        ref={track}
        role="slider"
        tabIndex={0}
        aria-label="Vị trí trong video"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(player.time)}
        aria-valuetext={`${formatTimecode(player.time, { tenths: false })} trên ${formatTimecode(duration, { tenths: false })}`}
        onPointerDown={(event) => { dragging.current = true; event.currentTarget.setPointerCapture(event.pointerId); seekAt(event.clientX) }}
        onPointerMove={(event) => { if (dragging.current) seekAt(event.clientX) }}
        onPointerUp={() => { dragging.current = false }}
        onKeyDown={(event) => {
          const moves = { ArrowRight: 5, ArrowLeft: -5, PageUp: 30, PageDown: -30 }
          if (moves[event.key] !== undefined) { event.preventDefault(); controls.skip(moves[event.key]) }
          if (event.key === 'Home') { event.preventDefault(); controls.seek(0) }
          if (event.key === 'End') { event.preventDefault(); controls.seek(duration) }
        }}
        className="group relative h-6 cursor-pointer touch-none"
      >
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-slate-200" />
        <div className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-slate-400" style={{ width: `${percent(player.time)}%` }} />
        {segments.map((segment) => (
          <button
            key={segment.id}
            type="button"
            title={`${segment.plate || 'Chưa đọc được'} · ${formatTimecode(segment.startSeconds)}`}
            aria-label={`Tới lượt ${segment.plate || 'chưa đọc được'} lúc ${formatTimecode(segment.startSeconds)}`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => { event.stopPropagation(); onSelect(segment) }}
            className={cx(
              'absolute top-1/2 h-3.5 min-w-[6px] -translate-y-1/2 rounded-sm transition-colors',
              segment.id === activeId ? 'z-10 bg-blue-600' : segment.match ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-slate-500 hover:bg-slate-700',
            )}
            style={{ left: `${percent(segment.startSeconds)}%`, width: `${Math.max(0.6, percent(segment.endSeconds) - percent(segment.startSeconds))}%` }}
          />
        ))}
        <div className="pointer-events-none absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded bg-slate-900" style={{ left: `${percent(player.time)}%` }} />
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-1">
        <IconButton icon={player.playing ? 'pause' : 'play_arrow'} label={player.playing ? 'Tạm dừng (Space)' : 'Phát (Space)'} onClick={controls.toggle} />
        <IconButton icon="restart_alt" label="Lùi 5 giây (←)" onClick={() => controls.skip(-5)} />
        <IconButton icon="fast_forward" label="Tới 5 giây (→)" onClick={() => controls.skip(5)} />
        <span className="ml-1 font-mono text-sm text-slate-700 tabular">
          {formatTimecode(player.time)} <span className="text-slate-400">/ {duration ? formatTimecode(duration) : '—'}</span>
        </span>
        <span className="flex-1" />
        <IconButton icon="skip_next" label="Lượt xe tiếp theo (N)" onClick={controls.next} disabled={!segments.length} />
        <Select aria-label="Tốc độ phát" value={player.rate} onChange={(event) => controls.setRate(Number(event.target.value))} className="h-8 w-[4.5rem] max-md:h-10">
          {RATES.map((rate) => <option key={rate} value={rate}>{String(rate).replace('.', ',')}×</option>)}
        </Select>
        <IconButton icon={player.muted ? 'volume_off' : 'volume_up'} label={player.muted ? 'Bật tiếng' : 'Tắt tiếng'} onClick={controls.toggleMute} />
        <IconButton icon="fullscreen" label="Toàn màn hình" onClick={controls.fullscreen} />
      </div>
    </div>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { cameraSnapshot, liveView } from '../../api/live.js'
import { authHeader, refreshAssetToken, resolveUrl, tokenUrl } from '../../lib/http.js'
import { formatDuration } from '../../lib/format.js'
import { demoPositionFromStats, demoTarget, loopDistance, secondsBehind, stepWithin } from '../../lib/livePlayback.js'
import { Button, ZoomPan, cx } from '../../ui'

const FRAME = 'relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900'
const MEDIA = 'h-full w-full object-contain'
const STEP_SECONDS = 5
const PLAYER_LABEL = 'Hình camera. Phím cách: tạm dừng hoặc phát; mũi tên trái, phải: lùi, tiến 5 giây'

/** Player frame with a caption (or the viewing controls) under it. */
function Framed({ children, note, bar, frameProps }) {
  const { className, ...rest } = frameProps || {}
  return (
    <figure className="min-w-0">
      <div className={cx(FRAME, className)} {...rest}>{children}</div>
      {bar || (note && <figcaption className="mt-1.5 text-sm text-slate-500">{note}</figcaption>)}
    </figure>
  )
}

/**
 * Pausing what the viewer sees, apart from recognition (which keeps running on the server).
 * Detached, the video no longer follows the live position: it can be paused, played, stepped
 * 5 s back or forward (never past `edge()`, what recognition or the recording has reached) and
 * zoomed. `goLive()` puts it back on the live position.
 */
function useDetach(ref, positions) {
  const [detached, setDetached] = useState(false)
  const [paused, setPaused] = useState(false)
  const [timing, setTiming] = useState({ lag: null, canBack: false, canForward: false })
  const detachedRef = useRef(false)
  const latest = useRef(positions)
  useEffect(() => { latest.current = positions })

  // Read from the video in handlers and timers only (never while rendering).
  const measure = () => {
    const video = ref.current
    if (!video) return
    const { edge, start, behind } = latest.current
    const position = video.currentTime
    setTiming({ lag: behind(), canBack: position - start() > 0.05, canForward: edge() - position > 0.05 })
  }
  const measureRef = useRef(measure)
  useEffect(() => { measureRef.current = measure })
  useEffect(() => {
    const video = ref.current
    if (!detached || !video) return undefined
    const update = () => measureRef.current()
    const timer = setInterval(update, 500) // keeps "chậm x giây" current while playing back
    video.addEventListener('seeked', update)
    return () => {
      clearInterval(timer)
      video.removeEventListener('seeked', update)
    }
  }, [detached, ref])
  useEffect(() => {
    const video = ref.current
    if (!video) return undefined
    const update = () => setPaused(video.paused)
    video.addEventListener('play', update)
    video.addEventListener('pause', update)
    return () => {
      video.removeEventListener('play', update)
      video.removeEventListener('pause', update)
    }
  }, [ref])

  const detach = () => {
    detachedRef.current = true
    setDetached(true)
    ref.current?.pause()
    measure()
  }
  const live = () => {
    detachedRef.current = false
    setDetached(false)
    latest.current.goLive()
  }
  const toggle = () => {
    const video = ref.current
    if (!video) return
    if (!detachedRef.current) detach()
    else if (video.paused) video.play().catch(() => {})
    else video.pause()
  }
  const step = (delta) => {
    const video = ref.current
    if (!video) return
    if (!detachedRef.current) detach()
    const { edge, start } = latest.current
    video.currentTime = stepWithin(video.currentTime, delta, start(), edge())
    measure()
  }
  const onKeyDown = (event) => {
    if (event.target instanceof Element && event.target.closest('button, input, select, textarea')) return
    if (event.key === ' ' || event.key === 'k') toggle()
    else if (event.key === 'ArrowLeft') step(-STEP_SECONDS)
    else if (event.key === 'ArrowRight') step(STEP_SECONDS)
    else return
    event.preventDefault()
  }

  return {
    detached,
    detachedRef,
    frameProps: {
      onKeyDown, // from the focusable picture inside (ZoomPan) or the buttons under it
      // A click on the live picture pauses it; detached, clicks and drags belong to zooming.
      onClick: () => { if (!detachedRef.current) detach() },
      className: detached ? undefined : 'cursor-pointer',
    },
    barProps: {
      detached,
      paused,
      ...timing,
      onDetach: detach,
      onLive: live,
      onToggle: toggle,
      onStep: step,
    },
  }
}

/** Under the player: pause while live; detached, step / play / back to live. */
function DetachBar({ detached, paused, lag, canBack, canForward, onDetach, onLive, onToggle, onStep, note }) {
  if (!detached) {
    return (
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <p className="min-w-0 flex-1 text-sm text-slate-500">{note}</p>
        <Button size="sm" icon="pause" onClick={onDetach} title="Dừng hình để xem kỹ hoặc phóng to; hệ thống vẫn nhận diện tiếp (phím cách)">Tạm dừng xem</Button>
      </div>
    )
  }
  const state = paused ? 'Đang tạm dừng' : 'Đang xem lại'
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-2">
      <Button size="sm" icon="chevron_left" disabled={!canBack} onClick={() => onStep(-STEP_SECONDS)} title="Lùi 5 giây (←)">5 giây</Button>
      <Button size="sm" icon={paused ? 'play_arrow' : 'pause'} onClick={onToggle} title="Phát hoặc dừng (phím cách)">{paused ? 'Phát' : 'Dừng'}</Button>
      <Button size="sm" iconRight="chevron_right" disabled={!canForward} onClick={() => onStep(STEP_SECONDS)} title="Tiến 5 giây (→)">5 giây</Button>
      <p className="min-w-0 flex-1 text-sm text-slate-600">
        <span className="font-medium text-slate-800">{lag != null && lag >= 0.5 ? `${state}, chậm ${formatDuration(lag)} so với trực tiếp.` : `${state}.`}</span>{' '}
        Hệ thống vẫn nhận diện tiếp. Cuộn chuột hoặc chụm hai ngón trên hình để phóng to, kéo để di chuyển.
      </p>
      <Button size="sm" variant="primary" icon="live_tv" onClick={onLive}>Về trực tiếp</Button>
    </div>
  )
}

/** Shown before a camera has video: the keyframe of the newest plate, refreshed while running. */
function SnapshotPlayer({ camera, running }) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    let alive = true
    let current = null
    const load = () =>
      cameraSnapshot(camera.id)
        .then((next) => {
          if (!alive) return next && URL.revokeObjectURL(next)
          if (current) URL.revokeObjectURL(current)
          current = next
          setSrc(next)
        })
        .catch(() => {})
    load()
    const timer = running ? setInterval(load, 3000) : null
    return () => {
      alive = false
      clearInterval(timer)
      if (current) URL.revokeObjectURL(current)
    }
  }, [camera.id, running])
  return (
    <Framed note={src ? 'Khung hình của biển số gần nhất. Video hiện khi phiên đang chạy.' : null}>
      {src ? (
        <img alt={`Khung hình của biển số gần nhất trên ${camera.name}`} className={MEDIA} src={src} />
      ) : (
        <div className="flex h-full items-center justify-center p-6 text-center text-base text-slate-300">
          {running ? 'Đang chờ video từ camera…' : 'Camera chưa chạy. Bấm "Bật phiên" để bắt đầu xem và nhận diện.'}
        </div>
      )}
    </Framed>
  )
}

/** Recording position the HLS player treats as "live": hls.js's sync point, else the end of what is seekable. */
function hlsEdge(video, hls) {
  const sync = hls?.liveSyncPosition
  if (Number.isFinite(sync)) return sync
  const ranges = video?.seekable
  return ranges?.length ? ranges.end(ranges.length - 1) : video?.currentTime ?? 0
}

/** HLS of the camera's rolling recording; hls.js is loaded only here. */
function HlsPlayer({ url, delay, onFailed }) {
  const ref = useRef(null)
  const hlsRef = useRef(null)
  const viewing = useDetach(ref, {
    edge: () => hlsEdge(ref.current, hlsRef.current),
    start: () => (ref.current?.seekable?.length ? ref.current.seekable.start(0) : 0),
    behind: () => Math.max(0, hlsEdge(ref.current, hlsRef.current) - ref.current.currentTime),
    goLive: () => {
      const video = ref.current
      if (!video) return
      video.currentTime = hlsEdge(video, hlsRef.current)
      video.play().catch(() => {})
    },
  })
  useEffect(() => {
    const video = ref.current
    let hls = null
    let cancelled = false
    const start = async () => {
      const { default: Hls } = await import('hls.js/light') // no subtitles, alternate audio or DRM: a camera has video only
      if (cancelled) return
      if (Hls.isSupported()) {
        hls = new Hls({
          liveSyncDurationCount: 1,
          xhrSetup: (xhr) => {
            const { Authorization } = authHeader()
            if (Authorization) xhr.setRequestHeader('Authorization', Authorization)
          },
        })
        hlsRef.current = hls
        // A camera that lost packets can record a frame the browser refuses to decode: reset the
        // decoder and go on (a few times a minute); give up only on repeated or other fatal errors.
        let recoveries = []
        hls.on(Hls.Events.ERROR, (_event, data) => {
          const now = Date.now()
          recoveries = recoveries.filter((at) => now - at < 60000)
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR && recoveries.length < 5) {
            recoveries.push(now)
            hls.recoverMediaError()
          } else if (data.fatal && data.type === Hls.ErrorTypes.NETWORK_ERROR && recoveries.length < 5) {
            recoveries.push(now)
            hls.startLoad()
          } else if (data.fatal) onFailed()
        })
        hls.loadSource(resolveUrl(url))
        hls.attachMedia(video)
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = tokenUrl(url) // the playlist passes the token on to its segments
      } else onFailed()
    }
    start().catch(onFailed)
    return () => {
      cancelled = true
      hlsRef.current = null
      hls?.destroy()
    }
  }, [url, onFailed])
  const note = `Video lấy từ bản ghi của camera nên chậm khoảng ${delay ?? '15–25'} giây so với thực tế.`
  return (
    <Framed bar={<DetachBar {...viewing.barProps} note={note} />} frameProps={viewing.frameProps}>
      <ZoomPan enabled={viewing.detached} focusable label={PLAYER_LABEL}>
        <video autoPlay className={MEDIA} muted playsInline ref={ref} />
      </ZoomPan>
    </Framed>
  )
}

let lastReload = 0
function reloadWithFreshToken(video, url) {
  if (Date.now() - lastReload < 30000) return // at most twice a minute, so a broken file does not loop
  lastReload = Date.now()
  refreshAssetToken().then(() => {
    const at = video.currentTime
    const paused = video.paused
    video.src = tokenUrl(url)
    video.addEventListener('loadedmetadata', () => {
      video.currentTime = at
      if (paused) video.pause() // autoplay would otherwise resume a viewer who paused to look closely
    }, { once: true })
  }).catch(() => {})
}

/** The demo file itself, kept where the live process is (it replays the file at real speed). */
function DemoPlayer({ url, view, stats, upload }) {
  const ref = useRef(null)
  const latest = useRef(view)
  const sync = useRef(() => {})
  const target = () => demoTarget(latest.current)
  const viewing = useDetach(ref, {
    edge: () => target() ?? ref.current?.duration ?? 0,
    start: () => 0,
    behind: () => secondsBehind(ref.current.currentTime, target(), latest.current.duration, view.loop),
    goLive: () => sync.current(true),
  })
  const { detachedRef } = viewing
  useEffect(() => {
    // Follows the live position every 2 s, except while the viewer is detached (or when forced back).
    sync.current = (force = false) => {
      const video = ref.current
      if (!video || (detachedRef.current && !force)) return
      const position = demoTarget(latest.current)
      if (position === null || !Number.isFinite(video.duration)) return
      if (force || loopDistance(video.currentTime, position, latest.current.duration) > 2) video.currentTime = position
      if (video.paused) video.play().catch(() => {})
    }
  }, [detachedRef])
  useEffect(() => {
    // Live stats arrive every couple of seconds; the view's position is the fallback.
    const position = demoPositionFromStats(stats)
    latest.current = position?.position_seconds != null ? { ...position, loop: view.loop } : view
  }, [stats, view])
  useEffect(() => {
    const video = ref.current
    const onMetadata = () => sync.current()
    video.addEventListener('loadedmetadata', onMetadata)
    const timer = setInterval(() => sync.current(), 2000)
    return () => {
      clearInterval(timer)
      video.removeEventListener('loadedmetadata', onMetadata)
    }
  }, [url])
  const note = `${upload ? `Video tải lên phát như camera live${view.loop === false ? ', một lần' : ', lặp lại'}` : 'Video demo'}; đồng bộ với vị trí đang nhận diện.`
  return (
    <Framed bar={<DetachBar {...viewing.barProps} note={note} />} frameProps={viewing.frameProps}>
      <ZoomPan enabled={viewing.detached} focusable label={PLAYER_LABEL}>
        {/* A long-playing video may outlive its asset token: reload it with a fresh one. */}
        <video autoPlay className={MEDIA} loop={view.loop !== false} muted onError={(event) => reloadWithFreshToken(event.currentTarget, url)} playsInline ref={ref} src={tokenUrl(url)} />
      </ZoomPan>
    </Framed>
  )
}

/**
 * A camera as video: YouTube embed, HLS of an IP camera's recording, or the demo file in sync
 * with recognition. Before any video exists it falls back to the newest plate keyframe.
 */
function LivePlayer({ camera, running, session }) {
  const [view, setView] = useState(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    liveView(camera.id)
      .then((value) => !cancelled && setView(value))
      .catch(() => !cancelled && setView({ kind: 'snapshot' }))
    return () => {
      cancelled = true
    }
  }, [camera.id, running, attempt])
  // While running without video yet (no recorded segment, no position), look again shortly.
  useEffect(() => {
    if (!running || (view && view.kind !== 'snapshot')) return undefined
    const timer = setTimeout(() => setAttempt((value) => value + 1), 5000)
    return () => clearTimeout(timer)
  }, [running, view])
  // A player that cannot go on (e.g. the camera reconnected into a new recording) asks again.
  const onFailed = useCallback(() => {
    setView({ kind: 'snapshot' })
    setTimeout(() => setAttempt((value) => value + 1), 3000)
  }, [])

  if (camera.source_type === 'youtube' || view?.kind === 'youtube') {
    const embed = camera.embed_url || view?.embed_url
    return (
      <Framed note="Trình phát YouTube chạy lệch nhận diện vài giây. Giờ của biển số là giờ của luồng khi xác định được.">
        {embed ? (
          <iframe allow="autoplay; encrypted-media; fullscreen" className="h-full w-full border-0" src={`${embed}?autoplay=1&mute=1`} title={`Trình phát ${camera.name}`} />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center text-base text-slate-300">Không nhúng được liên kết kênh này. Mở trực tiếp trên YouTube.</div>
        )}
      </Framed>
    )
  }
  if (running && view?.kind === 'hls') return <HlsPlayer delay={view.delay_seconds} onFailed={onFailed} url={view.url} />
  if (running && view?.kind === 'demo') return <DemoPlayer stats={session?.stats} upload={camera.source_type === 'media'} url={view.url} view={view} />
  return <SnapshotPlayer camera={camera} running={running} />
}

export default LivePlayer

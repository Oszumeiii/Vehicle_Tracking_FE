import { useCallback, useEffect, useRef, useState } from 'react'
import { cameraSnapshot, liveView } from '../api/live.js'
import { authHeader, resolveUrl, tokenUrl } from '../lib/http.js'
import { demoPositionFromStats, demoTarget, loopDistance } from '../lib/livePlayback.js'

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
    <div className="live-player-box">
      {src ? (
        <img alt={`Khung hình của biển số gần nhất trên ${camera.name}`} className="live-player" src={src} />
      ) : (
        <div className="live-player placeholder">
          {running ? 'Đang chờ video từ camera…' : camera.source_type === 'rtsp' ? 'Camera IP chưa chạy.' : camera.source_type === 'media' ? `Video upload: ${camera.url}. Bật phiên để phát như livestream.` : `Video demo: ${camera.url}. Bật phiên để xem.`}
        </div>
      )}
      {src && <span className="live-player-note">Khung hình của biển số gần nhất (chưa có video)</span>}
    </div>
  )
}

/** HLS of the camera's rolling recording; hls.js is loaded only here. */
function HlsPlayer({ url, delay, onFailed }) {
  const ref = useRef(null)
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
      hls?.destroy()
    }
  }, [url, onFailed])
  return (
    <div className="live-player-box">
      <video autoPlay className="live-player" muted playsInline ref={ref} />
      <span className="live-player-note">Video từ bản ghi của camera, chậm khoảng {delay ?? '15–25'} s so với thực tế</span>
    </div>
  )
}

/** The demo file itself, kept where the live process is (it replays the file at real speed). */
function DemoPlayer({ url, view, stats, upload }) {
  const ref = useRef(null)
  const latest = useRef(view)
  useEffect(() => {
    // Live stats arrive every couple of seconds; the view's position is the fallback.
    const position = demoPositionFromStats(stats)
    latest.current = position?.position_seconds != null ? { ...position, loop: view.loop } : view
  }, [stats, view])
  useEffect(() => {
    const video = ref.current
    const sync = () => {
      const target = demoTarget(latest.current)
      if (target === null || !Number.isFinite(video.duration)) return
      if (loopDistance(video.currentTime, target, latest.current.duration) > 2) video.currentTime = target
      if (video.paused) video.play().catch(() => {})
    }
    video.addEventListener('loadedmetadata', sync)
    const timer = setInterval(sync, 2000)
    return () => {
      clearInterval(timer)
      video.removeEventListener('loadedmetadata', sync)
    }
  }, [url])
  return (
    <div className="live-player-box">
      <video autoPlay className="live-player" loop={view.loop !== false} muted playsInline ref={ref} src={tokenUrl(url)} />
      <span className="live-player-note">
        {upload ? `Video upload phát như livestream${view.loop === false ? ' (một lần)' : ' (lặp lại)'}` : 'Video demo'}, đồng bộ với vị trí đang nhận diện
      </span>
    </div>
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
    return embed ? (
      <iframe allow="autoplay; encrypted-media" className="live-player" src={`${embed}?autoplay=1&mute=1`} title={`Trình phát ${camera.name}`} />
    ) : (
      <div className="live-player placeholder">Không nhúng được link kênh; mở trực tiếp trên YouTube.</div>
    )
  }
  if (running && view?.kind === 'hls') return <HlsPlayer delay={view.delay_seconds} onFailed={onFailed} url={view.url} />
  if (running && view?.kind === 'demo') return <DemoPlayer stats={session?.stats} upload={camera.source_type === 'media'} url={view.url} view={view} />
  return <SnapshotPlayer camera={camera} running={running} />
}

export default LivePlayer

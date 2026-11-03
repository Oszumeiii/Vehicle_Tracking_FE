import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listVideos, replayAsLive, setVideoPlaceTime } from '../api/live.js'
import { BRAZIL_TZ, TIME_ZONES, isoToZoned, locationBody, zonedClock, zonedToIso } from '../lib/journey.js'
import { Badge, Button } from '../ui'
import { LocationEditor } from './LocationEditor.jsx'

/** Edit when (in a chosen time zone) and where one video was filmed. */
function VideoForm({ video, cameras, onSaved, onCancel }) {
  const [zone, setZone] = useState(BRAZIL_TZ)
  const [local, setLocal] = useState(isoToZoned(video.recorded_at, BRAZIL_TZ))
  const [place, setPlace] = useState(video.location ? { ...video.location, name: video.location.name || '' } : null)
  const [state, setState] = useState('')
  const located = cameras.filter((camera) => camera.location)
  const changeZone = (next) => {
    // Keep the same instant, shown in the new zone.
    const iso = zonedToIso(local, zone)
    setZone(next)
    if (iso) setLocal(isoToZoned(iso, next))
  }
  const save = async () => {
    setState('saving')
    try {
      onSaved(await setVideoPlaceTime(video.id, { recorded_at: zonedToIso(local, zone), location: locationBody(place) }))
    } catch (error) {
      setState(error.message)
    }
  }
  return (
    <div className="video-form">
      <div className="video-form-row">
        <label>
          Khung hình đầu tiên được quay lúc
          <input onChange={(e) => setLocal(e.target.value)} step="1" type="datetime-local" value={local} />
        </label>
        <label>
          Múi giờ
          <select onChange={(e) => changeZone(e.target.value)} value={zone}>
            {TIME_ZONES.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
          </select>
        </label>
        {located.length > 0 && (
          <label>
            Quay từ camera
            <select
              onChange={(e) => {
                const camera = located.find((c) => c.id === e.target.value)
                if (camera) setPlace({ ...camera.location, name: camera.location.name || camera.name })
              }}
              value=""
            >
              <option value="">Lấy vị trí của camera…</option>
              {located.map((camera) => <option key={camera.id} value={camera.id}>{camera.name}</option>)}
            </select>
          </label>
        )}
      </div>
      <LocationEditor cameras={cameras} height={240} onChange={setPlace} value={place} />
      <div className="video-form-actions">
        <Button disabled={state === 'saving'} onClick={save}>Lưu</Button>
        <Button onClick={onCancel} variant="secondary">Hủy</Button>
        {state && state !== 'saving' && <span className="live-error">{state}</span>}
      </div>
    </div>
  )
}

/**
 * Uploaded videos and whether they can join journeys: a video needs the time its first frame
 * was filmed (and a place, to be drawn on the map). Footage of the Brazilian cameras is usually
 * timed in Brasília time.
 */
export function VideoSources({ cameras = [], onChanged, timeZone = BRAZIL_TZ }) {
  const [videos, setVideos] = useState(null)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(null)
  const navigate = useNavigate()
  const replay = async (video) => {
    setStarting(video.id)
    setError('')
    try {
      const camera = await replayAsLive(video)
      navigate(`/live?camera=${camera.id}`)
    } catch (replayError) {
      setError(replayError.message)
      setStarting(null)
    }
  }
  useEffect(() => {
    let cancelled = false
    listVideos()
      .then((items) => !cancelled && setVideos(items))
      .catch((loadError) => !cancelled && setError(loadError.message))
    return () => {
      cancelled = true
    }
  }, [])
  if (error && !videos) return <p className="live-error">{error}</p>
  if (!videos) return <p className="live-muted">Đang tải danh sách video…</p>
  if (!videos.length) return <p className="live-muted">Chưa có video upload nào.</p>
  return (
    <>
    {error && <p className="live-error" role="alert">{error}</p>}
    <ul className="video-sources">
      {videos.map((video) => (
        <li key={video.id}>
          <div className="video-source-row">
            <span className="video-source-name" title={video.original_name}>{video.original_name}</span>
            <span className="video-source-meta">
              {video.recorded_at ? <Badge tone="success">Quay lúc {zonedClock(video.recorded_at, timeZone)}</Badge> : <Badge tone="warning">Chưa có thời điểm quay</Badge>}
              {video.location ? <Badge tone="info">{video.location.name || `${video.location.latitude}, ${video.location.longitude}`}</Badge> : <Badge>Chưa có vị trí</Badge>}
              <span className="live-muted">tải lên {new Date(video.uploaded_at).toLocaleDateString('vi-VN')}</span>
            </span>
            <span className="video-source-actions">
              <Button disabled={starting !== null} icon="live_tv" loading={starting === video.id} onClick={() => replay(video)} size="sm" title="Phát video như một camera livestream: nhận diện theo thời gian thực trên trang Camera live" variant="secondary">Phát như livestream</Button>
              <Button onClick={() => setEditing(editing === video.id ? null : video.id)} size="sm" variant="secondary">{editing === video.id ? 'Đóng' : 'Khai báo'}</Button>
            </span>
          </div>
          {editing === video.id && (
            <VideoForm
              cameras={cameras}
              onCancel={() => setEditing(null)}
              onSaved={(saved) => {
                setVideos((list) => list.map((v) => (v.id === saved.id ? saved : v)))
                setEditing(null)
                onChanged?.()
              }}
              video={video}
            />
          )}
        </li>
      ))}
    </ul>
    </>
  )
}

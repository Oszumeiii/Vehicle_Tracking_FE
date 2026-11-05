import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listVideos, replayAsLive, setVideoPlaceTime } from '../api/live.js'
import { BRAZIL_TZ, TIME_ZONES, isoToZoned, locationBody, zonedClock, zonedToIso } from '../lib/journey.js'
import { formatRelative, truncateMiddle } from '../lib/format'
import { Badge, Button, EmptyState, Field, Input, Menu, Select, SkeletonList, useToast } from '../ui'
import { LocationEditor } from './LocationEditor.jsx'

/** Edit when (in a chosen time zone) and where one video was filmed. */
function VideoForm({ video, cameras, onSaved, onCancel }) {
  const toast = useToast()
  const [zone, setZone] = useState(BRAZIL_TZ)
  const [local, setLocal] = useState(isoToZoned(video.recorded_at, BRAZIL_TZ))
  const [place, setPlace] = useState(video.location ? { ...video.location, name: video.location.name || '' } : null)
  const [saving, setSaving] = useState(false)
  const located = cameras.filter((camera) => camera.location)
  const changeZone = (next) => {
    // Keep the same instant, shown in the new zone.
    const iso = zonedToIso(local, zone)
    setZone(next)
    if (iso) setLocal(isoToZoned(iso, next))
  }
  const save = async () => {
    setSaving(true)
    try {
      onSaved(await setVideoPlaceTime(video.id, { recorded_at: zonedToIso(local, zone), location: locationBody(place) }))
      toast.success('Đã lưu thời điểm và vị trí của video.')
    } catch (error) {
      toast.error(error)
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="flex flex-col gap-4 border-t border-slate-100 pt-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Khung hình đầu được quay lúc">
          {(props) => <Input {...props} type="datetime-local" step="1" value={local} onChange={(e) => setLocal(e.target.value)} />}
        </Field>
        <Field label="Múi giờ">
          {(props) => (
            <Select {...props} value={zone} onChange={(e) => changeZone(e.target.value)}>
              {TIME_ZONES.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
            </Select>
          )}
        </Field>
        {located.length > 0 && (
          <Field label="Lấy vị trí của camera" hint="Nếu video được quay từ một camera đã có vị trí." className="sm:col-span-2">
            {(props) => (
              <Select {...props} value="" onChange={(e) => { const camera = located.find((c) => c.id === e.target.value); if (camera) setPlace({ ...camera.location, name: camera.location.name || camera.name }) }}>
                <option value="">Chọn camera…</option>
                {located.map((camera) => <option key={camera.id} value={camera.id}>{camera.name}</option>)}
              </Select>
            )}
          </Field>
        )}
      </div>
      <LocationEditor cameras={cameras} height={240} onChange={setPlace} value={place} />
      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>Huỷ</Button>
        <Button variant="primary" icon="save" loading={saving} onClick={save}>Lưu</Button>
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
  const toast = useToast()
  const [videos, setVideos] = useState(null)
  const [editing, setEditing] = useState(null)
  const [starting, setStarting] = useState(null)
  const navigate = useNavigate()
  const replay = async (video) => {
    setStarting(video.id)
    try {
      const camera = await replayAsLive(video)
      navigate(`/live?camera=${camera.id}`)
    } catch (replayError) {
      toast.error(replayError)
      setStarting(null)
    }
  }
  useEffect(() => {
    let cancelled = false
    listVideos()
      .then((items) => !cancelled && setVideos(items))
      .catch((loadError) => { if (!cancelled) { setVideos([]); toast.error(loadError) } })
    return () => { cancelled = true }
  }, [toast])
  if (!videos) return <SkeletonList rows={3} />
  if (!videos.length) return <EmptyState compact icon="video_library" title="Chưa có video nào được tải lên" />
  return (
    <ul className="flex flex-col gap-2">
      {videos.map((video) => (
        <li key={video.id} className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-medium text-slate-900" title={video.original_name}>{truncateMiddle(video.original_name, 52)}</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
                {video.recorded_at ? <Badge tone="success" dot>Quay lúc {zonedClock(video.recorded_at, timeZone)}</Badge> : <Badge tone="warning" dot>Chưa có thời điểm quay</Badge>}
                {video.location ? <Badge>{video.location.name || `${video.location.latitude}, ${video.location.longitude}`}</Badge> : <Badge>Chưa có vị trí</Badge>}
                <span>tải lên {formatRelative(video.uploaded_at)}</span>
              </div>
            </div>
            <Button size="sm" variant={video.recorded_at ? 'secondary' : 'primary'} onClick={() => setEditing(editing === video.id ? null : video.id)}>{editing === video.id ? 'Đóng' : 'Khai báo'}</Button>
            <Menu label="Thao tác khác" items={[{ label: 'Phát như camera live', icon: 'live_tv', disabled: starting !== null, onClick: () => replay(video) }]} />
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
  )
}

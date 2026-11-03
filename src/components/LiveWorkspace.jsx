import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { editDistance, normalizePlate } from '../api/extractFrames.js'
import { ACTIVE, addWatch, cameraResults, createCamera, createDemoCamera, createRtspCamera, createMediaCamera, deleteCamera, listVideos, setCameraLocation, updateCamera, listCameras, listDemoVideos, listWatchlist, recordingCoverage, recordingPath, removeWatch, sessionLabels, setAlwaysOn, startSession, stopSession, videoSrc } from '../api/live.js'
import { followLiveEvents } from '../api/liveEvents.js'
import Icon from './Icon.jsx'
import LiveFeed from './LiveFeed.jsx'
import LivePlayer from './LivePlayer.jsx'
import PipelineView from './PipelineView.jsx'
import ZoneEditor from './ZoneEditor.jsx'
import { LocationEditor } from './LocationEditor.jsx'
import { locationBody } from '../lib/journey.js'
import { traceEntry } from '../lib/pipelineText.js'

const FEED_SIZE = 60
const TRACE_SIZE = 200

const fromEvent = (payload) => ({
  resultId: payload.result_id,
  text: payload.text,
  status: payload.confidence_status,
  capturedFrom: payload.captured_from,
  cropId: payload.detection_ids?.[2] ?? null,
  duplicate: Boolean(payload.duplicate_of_job_id),
  alerted: false,
})

const fromResult = (row) => ({
  resultId: row.id,
  text: row.effective_text || row.machine_text,
  status: row.confidence_status,
  capturedFrom: row.captured_from,
  cropId: null,
  duplicate: Boolean(row.duplicate_of_job_id),
  alerted: false,
  count: row.sighting_count,
  lastSeen: row.last_seen,
})

function beep() {
  try {
    const audio = new AudioContext()
    const tone = audio.createOscillator()
    tone.frequency.value = 880
    tone.connect(audio.destination)
    tone.start()
    tone.stop(audio.currentTime + 0.25)
  } catch {
    // Audio may be blocked until the user interacts with the page.
  }
}

const RTSP = '__rtsp'
const MEDIA = 'media:' // + id of an uploaded video replayed as if live
const isReplay = (camera) => camera?.source_type === 'file' || camera?.source_type === 'media'

function CameraForm({ onCreated, cameras }) {
  const [name, setName] = useState('')
  const [location, setLocation] = useState(null)
  const [placing, setPlacing] = useState(false)
  const [url, setUrl] = useState('')
  // '' YouTube Live, RTSP an IP camera, MEDIA+id an uploaded video, otherwise the demo video path.
  const [demo, setDemo] = useState('')
  const [demoVideos, setDemoVideos] = useState(null)
  const [uploads, setUploads] = useState([])
  const [loop, setLoop] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    listDemoVideos().then(setDemoVideos).catch(() => setDemoVideos(null))
    listVideos().then(setUploads).catch(() => setUploads([]))
  }, [])
  const mediaId = demo.startsWith(MEDIA) ? demo.slice(MEDIA.length) : null
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      const where = locationBody(location)
      const create = demo === RTSP ? () => createRtspCamera(name.trim(), url.trim(), where)
        : mediaId ? () => createMediaCamera(name.trim(), mediaId, loop, where || undefined)
        : demo ? () => createDemoCamera(name.trim(), demo, where) : () => createCamera(name.trim(), url.trim(), where)
      onCreated(await create())
      setName('')
      setUrl('')
      setDemo('')
      setLoop(false)
      setLocation(null)
      setPlacing(false)
    } catch (createError) {
      setError(createError.message)
    }
  }
  return (
    <form className="live-camera-form" onSubmit={submit}>
      <input aria-label="Tên camera" onChange={(event) => setName(event.target.value)} placeholder="Tên camera" required value={name} />
      <select aria-label="Nguồn camera" onChange={(event) => setDemo(event.target.value)} value={demo}>
        <option value="">YouTube Live</option>
        <option value={RTSP}>Camera IP (RTSP)</option>
        {uploads.length > 0 && (
          <optgroup label="Video đã upload (phát như livestream)">
            {uploads.map((video) => <option key={video.id} value={`${MEDIA}${video.id}`}>{video.original_name}</option>)}
          </optgroup>
        )}
        {demoVideos?.map((video) => <option key={video.path} value={video.path}>Video demo: {video.path}</option>)}
      </select>
      {!demo && <input aria-label="URL YouTube Live" onChange={(event) => setUrl(event.target.value)} placeholder="https://www.youtube.com/watch?v=…" required type="url" value={url} />}
      {demo === RTSP && (
        <input aria-label="URL camera RTSP" autoComplete="off" onChange={(event) => setUrl(event.target.value)}
          pattern="rtsps?://.+" placeholder="rtsp://user:mật-khẩu@192.168.1.10:554/stream" required title="URL bắt đầu bằng rtsp:// hoặc rtsps://" value={url} />
      )}
      {mediaId && (
        <label className="live-toggle">
          <input checked={loop} onChange={(event) => setLoop(event.target.checked)} type="checkbox" />
          Lặp lại (bỏ chọn: phát một lần rồi dừng)
        </label>
      )}
      <button className="live-link" onClick={() => setPlacing((open) => !open)} type="button">
        {locationBody(location) ? `Vị trí: ${location.name || `${location.latitude}, ${location.longitude}`}` : 'Chọn vị trí (tùy chọn)'}
      </button>
      {placing && <LocationEditor cameras={cameras} height={240} onChange={setLocation} value={location} />}
      <button className="live-button primary" type="submit"><Icon name="video" size={14} />Thêm camera</button>
      {error && <span className="live-error">{error}</span>}
    </form>
  )
}

/** Where the camera is, for journeys on the map; changes apply at once (not only to the next session). */
function CameraLocation({ camera, cameras, onSaved }) {
  const [value, setValue] = useState(camera.location ? { ...camera.location, name: camera.location.name || '' } : null)
  const [state, setState] = useState('')
  const save = async (location) => {
    setState('saving')
    try {
      onSaved(await setCameraLocation(camera.id, location))
      if (!location) setValue(null)
      setState('saved')
    } catch (error) {
      setState(error.message)
    }
  }
  const body = locationBody(value)
  return (
    <div className="camera-location">
      <p className="live-muted">Vị trí dùng để vẽ hành trình của xe qua các camera trên trang "Truy vết hành trình".</p>
      <LocationEditor cameras={cameras.filter((c) => c.id !== camera.id)} onChange={(next) => { setValue(next); setState('') }} value={value} />
      <div className="live-actions">
        <button className="live-button primary" disabled={!body || state === 'saving'} onClick={() => save(body)} type="button">Lưu vị trí</button>
        {camera.location && <button className="live-link" disabled={state === 'saving'} onClick={() => save(null)} type="button">Xóa vị trí</button>}
        {state === 'saved' && <span className="live-muted" role="status">Đã lưu.</span>}
        {state && !['saved', 'saving'].includes(state) && <span className="live-error">{state}</span>}
      </div>
    </div>
  )
}

function Stats({ session }) {
  const stats = session?.stats || {}
  const seconds = (value) => (value == null ? '—' : `${Math.max(0, value).toFixed(2)}s`)
  const items = [
    ['Track', session?.tracks_count ?? 0],
    ['Frame đọc', stats.frames_read ?? '—'],
    ['Frame bỏ', stats.frames_dropped ?? '—'],
    ['Trễ xử lý', seconds(stats.lag_seconds)],
    ['Trễ nguồn', seconds(stats.source_lag_seconds)],
    ['Track đang mở', stats.active_tracks ?? '—'],
  ]
  return (
    <div className="live-stats">
      {items.map(([label, value]) => <span key={label}><small>{label}</small><strong>{value}</strong></span>)}
      {stats.sampling_scale < 1 && (
        <span className="live-shared" title="Nhiều camera dùng chung GPU nên detector lấy mẫu ít frame hơn">
          <small>Chia GPU</small><strong>×{stats.sampling_scale}</strong>
        </span>
      )}
    </div>
  )
}

function Watchlist() {
  const [items, setItems] = useState([])
  const [plate, setPlate] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const refresh = useCallback(() => listWatchlist().then(setItems).catch((e) => setError(e.message)), [])
  useEffect(() => {
    refresh()
  }, [refresh])
  const add = async (event) => {
    event.preventDefault()
    setError('')
    try {
      await addWatch(plate, note)
      setPlate('')
      setNote('')
      refresh()
    } catch (addError) {
      setError(addError.message)
    }
  }
  return (
    <div className="live-watchlist">
      <p className="live-muted">Biển trong danh sách xuất hiện trên camera của bạn (khớp hoặc lệch 1 ký tự) sẽ hiện cảnh báo ngay.</p>
      <form className="live-watch-form" onSubmit={add}>
        <input aria-label="Biển số theo dõi" maxLength={16} onChange={(event) => setPlate(event.target.value.toUpperCase())} placeholder="ABC1D23" required value={plate} />
        <input aria-label="Ghi chú" maxLength={500} onChange={(event) => setNote(event.target.value)} placeholder="Ghi chú (tùy chọn)" value={note} />
        <button className="live-button primary" type="submit"><Icon name="bell" size={14} />Theo dõi</button>
      </form>
      {error && <span className="live-error">{error}</span>}
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <span className="result-card-plate">{item.plate}</span>
            <span className="live-muted">{item.note}</span>
            <button className="live-link" onClick={() => removeWatch(item.id).then(refresh)} type="button">Bỏ theo dõi</button>
          </li>
        ))}
        {!items.length && <li className="live-muted">Chưa theo dõi biển nào.</li>}
      </ul>
    </div>
  )
}

const toLocalInput = (date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 19)
}

/** The camera's rolling recording: what is still kept, and two minutes around a chosen time. */
function Recording({ camera, at }) {
  const [spans, setSpans] = useState(null)
  const [error, setError] = useState('')
  const [moment, setMoment] = useState(at ? toLocalInput(new Date(at)) : '')
  const [src, setSrc] = useState('')
  useEffect(() => {
    recordingCoverage(camera.id)
      .then((items) => {
        setSpans(items)
        if (!at && items.length) setMoment(toLocalInput(new Date(Date.parse(items[items.length - 1].to) - 120000)))
      })
      .catch((loadError) => setError(loadError.message))
  }, [camera.id, at])
  const play = (value = moment) => {
    if (!value) return
    const center = new Date(value).getTime()
    const span = spans?.find((item) => Date.parse(item.from) <= center && Date.parse(item.to) >= center)
    if (!span) {
      setSrc('')
      setError('Thời điểm này không còn trong bản ghi.')
      return
    }
    setError('')
    const from = new Date(Math.max(Date.parse(span.from), center - 60000)).toISOString()
    const to = new Date(Math.min(Date.parse(span.to), center + 60000)).toISOString()
    setSrc(videoSrc(recordingPath(camera.id, from, to)))
  }
  useEffect(() => {
    if (at && spans) play(toLocalInput(new Date(at)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spans])
  if (!spans && !error) return <p className="live-muted">Đang tải bản ghi…</p>
  return (
    <div className="live-recording">
      <p className="live-muted">
        Camera được ghi liên tục và giữ trong vài giờ gần nhất.{' '}
        {spans?.length ? `Còn ${spans.length} khoảng: ${spans.map((s) => `${new Date(s.from).toLocaleTimeString('vi-VN')}–${new Date(s.to).toLocaleTimeString('vi-VN')}`).join(', ')}.` : 'Chưa có bản ghi nào.'}
      </p>
      <div className="live-recording-controls">
        <input aria-label="Thời điểm cần xem" onChange={(event) => setMoment(event.target.value)} step="1" type="datetime-local" value={moment} />
        <button className="live-button primary" disabled={!spans?.length} onClick={() => play()} type="button"><Icon name="video" size={14} />Xem 2 phút quanh mốc</button>
      </div>
      {error && <span className="live-error">{error}</span>}
      {src && <video autoPlay className="live-recording-video" controls key={src} muted src={src} />}
    </div>
  )
}

function History({ camera, plate, isHighlighted, onRecording }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    cameraResults(camera.id, { plate, sightings: true, limit: 60 })
      .then((page) => setRows(page.items.map(fromResult)))
      .catch((loadError) => setError(loadError.message))
  }, [camera.id, plate])
  if (error) return <span className="live-error">{error}</span>
  if (!rows) return <p className="live-muted">Đang tải…</p>
  return (
    <>
      <p className="live-muted">{plate ? `Các lượt xuất hiện của biển ${plate}` : 'Các lượt xe đã ghi nhận'}: mỗi dòng gộp các track cùng biển trong vài phút.</p>
      <LiveFeed emptyText="Chưa có kết quả nào." isHighlighted={isHighlighted} onRecording={onRecording} tracks={rows} />
    </>
  )
}

/** YouTube Live cameras: player, session control, plates in real time, zones, watchlist. */
function LiveWorkspace({ licensePlate }) {
  const [params] = useSearchParams()
  const wanted = params.get('camera')
  const [cameras, setCameras] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [session, setSession] = useState(null)
  const [tracks, setTracks] = useState([])
  const [traces, setTraces] = useState([])
  const [tab, setTab] = useState('feed')
  const [recordingAt, setRecordingAt] = useState(null)
  const [stream, setStream] = useState('')
  const [alerts, setAlerts] = useState([])
  const [sound, setSound] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const soundRef = useRef(sound)
  useEffect(() => {
    soundRef.current = sound
  }, [sound])

  const camera = cameras.find((c) => c.id === selectedId) || null
  const target = normalizePlate(licensePlate)
  const isHighlighted = useCallback(
    (track) => track.alerted || Boolean(target && track.text && editDistance(normalizePlate(track.text), target) <= 1),
    [target],
  )

  const selectedRef = useRef(selectedId)
  useEffect(() => {
    selectedRef.current = selectedId
  }, [selectedId])
  // Switching camera clears what belonged to the previous one before its stream opens.
  const selectCamera = useCallback((next) => {
    setSelectedId(next?.id ?? null)
    setTracks([])
    setTraces([])
    setSession(next?.active_session || null)
  }, [])

  const refreshCameras = useCallback(async () => {
    const list = await listCameras()
    setCameras(list)
    const current = list.find((c) => c.id === selectedRef.current)
    if (!current) selectCamera(list[0])
    return list
  }, [selectCamera])

  useEffect(() => {
    listCameras()
      .then((list) => {
        setCameras(list)
        selectCamera(list.find((c) => c.id === wanted) || list[0])
      })
      .catch((loadError) => setError(loadError.message))
  }, [selectCamera, wanted])

  // A demo camera replays a file and has no recording tab; its tracks' videos are cut from the file.
  const hasRecording = !isReplay(camera)
  const openRecording = (at) => {
    setRecordingAt(at)
    setTab('recording')
  }
  const replaceCamera = (updated) => setCameras((list) => list.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)))

  // Recent stored plates first, then follow the camera's event stream.
  useEffect(() => {
    if (!selectedId) return undefined
    cameraResults(selectedId, { limit: 20 })
      .then((page) => setTracks((current) => (current.length ? current : page.items.map(fromResult))))
      .catch(() => {})
    const close = followLiveEvents(
      { stream_source_id: selectedId },
      {
        onState: setStream,
        onEvent: ({ type, data }) => {
          if (type === 'session') {
            setSession(data)
            setCameras((list) =>
              list.map((c) => (c.id === data.stream_source_id ? { ...c, active_session: ACTIVE.includes(data.status) ? data : null } : c)),
            )
          }
          else if (type === 'trace') {
            const entry = traceEntry(data)
            if (entry) setTraces((list) => [entry, ...list.filter((t) => t.id !== entry.id)].slice(0, TRACE_SIZE))
          }
          else if (type === 'track') {
            setTracks((list) => [fromEvent(data.payload), ...list.filter((t) => t.resultId !== data.payload.result_id)].slice(0, FEED_SIZE))
            // The OCR'd track was stored: its log line now opens the evidence.
            setTraces((list) => list.map((t) => (t.kind === 'ocr' && t.sessionId === data.live_session_id && t.track === data.payload.track
              ? { ...t, resultId: data.payload.result_id } : t)))
          }
          else if (type === 'alert') {
            const alert = { id: `${data.payload.result_id}-${data.payload.watchlist_id}`, ...data.payload }
            setTracks((list) => list.map((t) => (t.resultId === alert.result_id ? { ...t, alerted: true } : t)))
            setTraces((list) => list.map((t) => (t.resultId === alert.result_id ? { ...t, alerted: true } : t)))
            setAlerts((list) => [alert, ...list].slice(0, 4))
            setTimeout(() => setAlerts((list) => list.filter((a) => a.id !== alert.id)), 12000)
            if (soundRef.current) beep()
          }
        },
      },
    )
    return close
  }, [selectedId])

  const act = async (action) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (actionError) {
      setError(actionError.message)
    } finally {
      setBusy(false)
    }
  }
  const active = session && ACTIVE.includes(session.status)

  return (
    <div className="live-workspace">
      <aside className="live-cameras">
        <h2>Camera</h2>
        {cameras.map((c) => (
          <button className={c.id === selectedId ? 'active' : ''} key={c.id} onClick={() => selectCamera(c)} type="button">
            <span>{c.name}</span>
            <small>
              {c.active_session ? sessionLabels[c.active_session.status] : 'Không chạy'}
              {c.always_on && ' · 24/7'}
            </small>
          </button>
        ))}
        {!cameras.length && <p className="live-muted">Chưa có camera. Thêm một URL YouTube Live bên dưới.</p>}
        <CameraForm cameras={cameras} onCreated={(created) => { setCameras((list) => [created, ...list]); selectCamera(created) }} />
      </aside>

      {camera ? (
        <section className="live-main">
          <div className="live-heading">
            <div>
              <h2>{camera.name}</h2>
              <span className={`live-status ${session?.status || 'idle'}`}><i />{session ? sessionLabels[session.status] : 'Chưa chạy'}</span>
              {session?.error_code && <span className="live-error">{session.error_code}</span>}
              {session?.status === 'queued' && <span className="live-muted">Đang chờ GPU: một job upload đang chạy, hoặc đã đủ số camera chạy cùng lúc.</span>}
              <span className="live-muted">SSE: {stream || '—'}</span>
            </div>
            <div className="live-actions">
              {active ? (
                <button className="live-button" disabled={busy || session.status === 'stopping'} onClick={() => act(async () => { setSession(await stopSession(session.id)); await refreshCameras() })} type="button">Dừng phiên</button>
              ) : (
                <button className="live-button primary" disabled={busy} onClick={() => act(async () => setSession(await startSession(camera.id)))} type="button"><Icon name="play" size={13} />Bật phiên</button>
              )}
              <label className="live-toggle">
                <input checked={camera.always_on} disabled={busy} onChange={(event) => act(async () => replaceCamera(await setAlwaysOn(camera, event.target.checked)))} type="checkbox" />
                Chạy 24/7
              </label>
              {camera.source_type === 'media' && (
                <label className="live-toggle" title="Bỏ chọn: phát video một lần rồi phiên tự kết thúc">
                  <input checked={camera.replay_loop} disabled={busy} onChange={(event) => act(async () => replaceCamera(await updateCamera(camera.id, { loop: event.target.checked })))} type="checkbox" />
                  Lặp lại
                </label>
              )}
              <label className="live-toggle">
                <input checked={sound} onChange={(event) => setSound(event.target.checked)} type="checkbox" />
                Âm báo
              </label>
              <button className="live-link" disabled={busy || active} onClick={() => act(async () => { await deleteCamera(camera.id); selectCamera(null); await refreshCameras() })} title="Chỉ xóa được camera không còn phiên" type="button">Xóa camera</button>
            </div>
          </div>
          {error && <div className="api-error" role="alert"><strong>Không thực hiện được</strong><span>{error}</span></div>}

          <div className="live-stage">
            <LivePlayer camera={camera} running={Boolean(active)} session={session} />
            <Stats session={session} />
          </div>
          {camera.source_type === 'media' ? <p className="live-muted">Video upload "{camera.url}" phát như livestream: đi qua đúng pipeline nhận diện của luồng live, với tốc độ thật. {camera.replay_loop ? 'Phát lặp lại.' : 'Phát một lần, hết video thì phiên tự kết thúc.'} Kết quả xử lý theo lô của video (trang Tra cứu video) không bị ảnh hưởng.</p>
            : camera.source_type === 'file' ? <p className="live-muted">Camera demo phát lại video có sẵn theo vòng lặp, với tốc độ như luồng thật.</p>
            : camera.source_type === 'rtsp' ? <p className="live-muted">Camera IP: video lấy từ bản ghi đệm nên chậm hơn thực tế vài chục giây; mật khẩu trong URL không được gửi về trình duyệt.</p>
            : <p className="live-muted">Trình phát chạy lệch nhận diện vài giây. Giờ của biển số là giờ của luồng khi xác định được.</p>}

          <div className="source-tabs live-tabs" role="tablist">
            {[['feed', 'Biển số real-time'], ['pipeline', 'Quá trình xử lý'], ['history', 'Lịch sử'], ...(isReplay(camera) ? [] : [['recording', 'Bản ghi']]), ['zones', 'Vùng loại trừ'], ['location', 'Vị trí'], ['watchlist', 'Watchlist']].map(([key, label]) => (
              <button aria-selected={tab === key} className={tab === key ? 'active' : ''} key={key} onClick={() => setTab(key)} role="tab" type="button">{label}</button>
            ))}
          </div>
          {tab === 'feed' && <LiveFeed emptyText={active ? 'Đang chờ biển số đầu tiên…' : 'Bật phiên để bắt đầu nhận diện.'} isHighlighted={isHighlighted} onRecording={hasRecording ? openRecording : undefined} tracks={tracks} />}
          {tab === 'pipeline' && <PipelineView active={Boolean(active)} session={session} traces={traces} />}
          {tab === 'history' && <History camera={camera} isHighlighted={isHighlighted} key={`${camera.id}-${target}`} onRecording={hasRecording ? openRecording : undefined} plate={target} />}
          {tab === 'recording' && <Recording at={recordingAt} camera={camera} key={`${camera.id}-${recordingAt || ''}`} />}
          {tab === 'zones' && <ZoneEditor camera={camera} key={camera.id} onSaved={replaceCamera} />}
          {tab === 'location' && <CameraLocation camera={camera} cameras={cameras} key={camera.id} onSaved={replaceCamera} />}
          {tab === 'watchlist' && <Watchlist />}
        </section>
      ) : (
        <section className="live-main"><p className="live-empty">Chọn hoặc thêm một camera.</p></section>
      )}

      <div className="live-alerts" aria-live="assertive">
        {alerts.map((alert) => (
          <div className="live-alert" key={alert.id}>
            <Icon name="bell" size={16} />
            <span>Phát hiện <b>{alert.plate}</b>{alert.distance ? ` (gần khớp ${alert.watch_plate})` : ''} · {new Date(alert.captured_from).toLocaleTimeString('vi-VN')}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default LiveWorkspace

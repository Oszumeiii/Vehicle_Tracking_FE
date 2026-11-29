import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ACTIVE, cameraResults, latestSession, listCameras, listPipelines, sessionLabels, setAlwaysOn, setCameraPipeline, startSession, stopSession, updateCamera } from '../api/live.js'
import { followLiveEvents } from '../api/liveEvents.js'
import { cleanPlateInput, editDistance, normalizePlate } from '../lib/plate'
import { matchOfRead } from '../lib/similar.js'
import { traceEntry } from '../lib/pipelineText.js'
import { autoRestartText } from '../lib/autoRestart.js'
import { alertHeadline } from '../lib/watchlist.js'
import { cameraPipeline, findPipeline, isLivePipeline, modelLabel, pipelineOption } from '../lib/pipelines.js'
import { formatClock, formatDateTime, formatNumber } from '../lib/format'
import { SESSION_ERRORS } from '../lib/labels'
import { translateDetail } from '../lib/errorMessages'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { AddCameraModal } from '../features/live/AddCameraModal'
import LivePlayer from '../features/live/LivePlayer'
import { LiveFeed } from '../features/live/LiveFeed'
import { PipelineView } from '../features/live/PipelineView'
import { SimilarResults } from '../features/live/SimilarResults'
import { CameraSettings, History, Recording, WatchlistDrawer, fromResult } from '../features/live/CameraTabs'
import {
  Badge, Button, EmptyState, ErrorState, Input, Menu, Notice, PlateInput, Select, SkeletonList, Stat, Tabs, cx, usePageTitle, useShortcut,
} from '../ui'

const FEED_SIZE = 60
const TRACE_SIZE = 200
const isReplay = (camera) => camera?.source_type === 'file' || camera?.source_type === 'media'
const SOURCE = { youtube: 'YouTube', rtsp: 'Camera IP', media: 'Phát lại video', file: 'Video demo' }
const SESSION_TONE = { running: 'success', queued: 'warning', starting: 'warning', reconnecting: 'warning', stopping: 'warning', failed: 'danger', interrupted: 'danger' }
const DOT = { success: 'bg-emerald-600', warning: 'bg-amber-500', danger: 'bg-red-600', neutral: 'bg-slate-300' }

const fromEvent = (payload, sessionId) => ({
  resultId: payload.result_id,
  text: payload.text,
  status: payload.confidence_status,
  capturedFrom: payload.captured_from,
  sessionId,
  videoSeconds: payload.start_seconds ?? null,
  cropId: payload.detection_ids?.[2] ?? null,
  duplicate: Boolean(payload.duplicate_of_job_id),
  alerted: false,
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

function sessionState(session) {
  if (!session) return { label: 'Chưa chạy', tone: 'neutral' }
  return { label: sessionLabels[session.status] || session.status, tone: SESSION_TONE[session.status] || 'neutral' }
}

/** Left column: every camera as one fixed-height row (name, then status · source). */
function CameraList({ cameras, selectedId, onSelect, onAdd, loading, error, onRetry }) {
  const [filter, setFilter] = useState('')
  const shown = cameras.filter((camera) => camera.name.toLowerCase().includes(filter.trim().toLowerCase()))
  return (
    <aside aria-label="Danh sách camera" className="flex min-h-0 flex-col border-slate-200 bg-white max-lg:max-h-72 max-lg:border-b lg:w-72 lg:shrink-0 lg:border-r">
      <div className="border-b border-slate-200 p-3">
        <Input icon="search" aria-label="Lọc camera theo tên" placeholder="Lọc camera" value={filter} onChange={(event) => setFilter(event.target.value)} />
      </div>
      {loading ? <SkeletonList className="p-3" rows={4} /> : error ? <ErrorState compact error={error} onRetry={onRetry} /> : !cameras.length ? (
        <EmptyState compact icon="videocam" title="Chưa có camera" description="Thêm một luồng YouTube Live, camera IP hoặc phát lại một video." action={<Button variant="primary" icon="add" onClick={onAdd}>Thêm camera</Button>} />
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto p-2">
          {shown.map((camera) => {
            const state = sessionState(camera.active_session)
            const selected = camera.id === selectedId
            const shared = camera.active_session?.stats?.sampling_scale < 1
            return (
              <li key={camera.id}>
                <button
                  type="button"
                  onClick={() => onSelect(camera)}
                  aria-current={selected ? 'true' : undefined}
                  title={camera.name}
                  className={cx(
                    'flex h-14 w-full min-w-0 flex-col justify-center gap-0.5 rounded-md border-l-2 px-3 text-left transition-colors',
                    selected ? 'border-blue-600 bg-blue-50' : 'border-transparent hover:bg-slate-50',
                  )}
                >
                  <span className={cx('w-full truncate text-base', selected ? 'font-medium text-slate-900' : 'text-slate-800')}>{camera.name}</span>
                  <span className="flex w-full min-w-0 items-center gap-1.5 text-sm text-slate-500">
                    <span className={cx('h-2 w-2 shrink-0 rounded-full', DOT[state.tone])} aria-hidden="true" />
                    <span className="truncate">{state.label} · {SOURCE[camera.source_type] || 'Luồng'}{camera.always_on ? ' · 24/7' : ''}{shared ? ' · chia GPU' : ''}</span>
                  </span>
                </button>
              </li>
            )
          })}
          {!shown.length && <li className="px-3 py-4 text-sm text-slate-500">Không có camera nào tên chứa "{filter}".</li>}
        </ul>
      )}
    </aside>
  )
}

/** Session counters as one row under the player. */
function StatsRow({ session }) {
  const stats = session?.stats || {}
  const seconds = (value) => (value == null ? '—' : `${formatNumber(Math.max(0, value), 1)} giây`)
  const count = (value) => (value == null ? '—' : formatNumber(value))
  return (
    <dl className="grid grid-cols-3 gap-x-4 gap-y-3 rounded-lg border border-slate-200 bg-white px-4 py-3 sm:grid-cols-6">
      <Stat label="Lượt theo dõi" value={count(session?.tracks_count ?? (session ? 0 : null))} />
      <Stat label="Đang theo dõi" value={count(stats.active_tracks)} />
      <Stat label="Khung hình đọc" value={count(stats.frames_read)} />
      <Stat label="Khung hình bỏ" value={count(stats.frames_dropped)} hint="Bỏ khi máy còn bận, để nhận diện không trễ dần" />
      <Stat label="Trễ xử lý" value={seconds(stats.lag_seconds)} tone={stats.lag_seconds > 10 ? 'warning' : undefined} />
      <Stat label="Trễ nguồn" value={seconds(stats.source_lag_seconds)} />
    </dl>
  )
}

/** Watchlist hits: a short-lived banner stack at the top right (and an optional beep). */
function Alerts({ alerts, onDismiss }) {
  if (!alerts.length) return null
  return (
    <div aria-live="assertive" className="fixed right-4 top-4 z-[60] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
      {alerts.map((alert) => {
        const high = alert.priority === 'high'
        const headline = alertHeadline(alert)
        return (
          <div
            key={alert.id}
            role="alert"
            className={cx(
              'flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-base shadow-lg',
              high ? 'border-red-300 bg-red-50 text-red-900' : 'border-amber-300 bg-amber-50 text-amber-900',
            )}
          >
            <MaterialIcon name="bell" className="mt-0.5 text-[16px]" />
            <span className="flex-1">
              {headline && <span className="block text-sm font-semibold uppercase tracking-wide">{headline}</span>}
              Phát hiện <span className="font-mono font-semibold">{alert.plate}</span>
              {alert.match_reason === 'alternative' && typeof alert.match_probability === 'number'
                ? <> (có thể là <span className="font-mono">{alert.watch_plate}</span>, model cân nhắc {Math.round(alert.match_probability * 100)}%)</>
                : alert.distance ? <> (gần khớp <span className="font-mono">{alert.watch_plate}</span>)</> : null} lúc {formatClock(alert.captured_from)}
              {alert.note && <span className="mt-0.5 block text-sm opacity-80">{alert.note}</span>}
            </span>
            <button type="button" aria-label="Đóng cảnh báo" onClick={() => onDismiss(alert.id)} className={cx('-m-1 rounded p-1', high ? 'text-red-700 hover:text-red-900' : 'text-amber-700 hover:text-amber-900')}>
              <MaterialIcon name="close" className="text-[16px]" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

/** Camera live: cameras on the left, the selected one (player, stats, tabs) on the right. */
export function LivePage() {
  usePageTitle('Camera live')
  const [params, setParams] = useSearchParams()
  const wanted = params.get('camera')
  const [cameras, setCameras] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [session, setSession] = useState(null)
  const [tracks, setTracks] = useState([])
  // The session whose plates the feed shows: the running one, else the camera's last.
  const [feedSession, setFeedSession] = useState(null)
  const [traces, setTraces] = useState([])
  const [tab, setTab] = useState('feed')
  const [recordingAt, setRecordingAt] = useState(null)
  const [stream, setStream] = useState('')
  const [alerts, setAlerts] = useState([])
  const [sound, setSound] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [plate, setPlate] = useState('')
  const [adding, setAdding] = useState(false)
  const [watching, setWatching] = useState(false)
  const [watchCount, setWatchCount] = useState(null)
  const [pipelines, setPipelines] = useState([])
  // The model picked next to "Bật phiên" (null: the camera's own model).
  const [choice, setChoice] = useState(null)
  const plateRef = useRef(null)
  const soundRef = useRef(sound)
  useEffect(() => { soundRef.current = sound }, [sound])

  const camera = cameras.find((c) => c.id === selectedId) || null
  const target = cleanPlateInput(plate)
  // The plate searched once typing pauses: the approximate-search panel and its summary.
  const [searched, setSearched] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setSearched(target), 400)
    return () => clearTimeout(timer)
  }, [target])
  const [summary, setSummary] = useState(null)
  const [refresh, setRefresh] = useState(0)
  const summaryRef = useRef(null)
  const refreshTimer = useRef(null)
  const current = summary && summary.plate === target ? summary : null
  useEffect(() => { summaryRef.current = current }, [current])
  useEffect(() => () => clearTimeout(refreshTimer.current), [])
  // Look-alike spellings of the search (I/1, B/8...) once its summary is in; until then one character off.
  const matchOf = useCallback((track) => (current ? matchOfRead(track.text, current) : null), [current])
  const isHighlighted = useCallback(
    (track) => track.alerted || Boolean(target && track.text && (current ? matchOfRead(track.text, current) : editDistance(normalizePlate(track.text), target) <= 1)),
    [target, current],
  )
  useShortcut('/', useCallback(() => plateRef.current?.focus(), []))

  const selectedRef = useRef(selectedId)
  useEffect(() => { selectedRef.current = selectedId }, [selectedId])
  // Switching camera clears what belonged to the previous one before its stream opens.
  const selectCamera = useCallback((next) => {
    setSelectedId(next?.id ?? null)
    setTracks([])
    setFeedSession(null)
    setTraces([])
    setError('')
    setSession(next?.active_session || null)
    setChoice(null)
    setParams(next ? { camera: next.id } : {}, { replace: true })
  }, [setParams])

  const load = useCallback(() => {
    setLoading(true)
    setLoadError(null)
    return listCameras()
      .then((list) => {
        setCameras(list)
        const current = list.find((c) => c.id === (selectedRef.current || wanted)) || list[0]
        if (current?.id !== selectedRef.current) selectCamera(current)
        return list
      })
      .catch((failure) => setLoadError(failure))
      .finally(() => setLoading(false))
  }, [selectCamera, wanted])
  useEffect(() => { load() }, [load])
  // Pipelines name the OCR model each camera runs; without them the badge is just left out.
  useEffect(() => { listPipelines().then(setPipelines).catch(() => {}) }, [])

  const hasRecording = !isReplay(camera)
  const openRecording = (at) => { setRecordingAt(at); setTab('recording') }
  const replaceCamera = (updated) => setCameras((list) => list.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)))

  // The last session's newest stored plates first (never a mix of sessions), then follow the event stream.
  useEffect(() => {
    if (!selectedId) return undefined
    let cancelled = false
    latestSession(selectedId)
      .then(async (last) => {
        if (!last) return
        const page = await cameraResults(selectedId, { limit: 20, session: last.id })
        if (cancelled) return
        setFeedSession((current) => current || last)
        setTracks((current) => (current.length ? current : page.items.map(fromResult)))
      })
      .catch(() => {})
    const stop = followLiveEvents({ stream_source_id: selectedId }, {
      onState: setStream,
      onEvent: ({ type, data }) => {
        if (type === 'session') {
          setSession(data)
          // A new session starts with an empty feed; a finished one keeps its plates.
          if (ACTIVE.includes(data.status)) setTracks((list) => list.filter((t) => t.sessionId === data.id))
          setFeedSession((current) => (!current || current.id === data.id || ACTIVE.includes(data.status) ? data : current))
          setCameras((list) => list.map((c) => (c.id === data.stream_source_id ? { ...c, active_session: ACTIVE.includes(data.status) ? data : null } : c)))
        } else if (type === 'trace') {
          const entry = traceEntry(data)
          if (entry) setTraces((list) => [entry, ...list.filter((t) => t.id !== entry.id)].slice(0, TRACE_SIZE))
        } else if (type === 'track') {
          setTracks((list) => [
            fromEvent(data.payload, data.live_session_id),
            ...list.filter((t) => t.sessionId === data.live_session_id && t.resultId !== data.payload.result_id),
          ].slice(0, FEED_SIZE))
          // A read of the searched plate or a look-alike: refresh the search a moment later.
          if (summaryRef.current && matchOfRead(data.payload.text, summaryRef.current)) {
            clearTimeout(refreshTimer.current)
            refreshTimer.current = setTimeout(() => setRefresh((n) => n + 1), 1000)
          }
          // The OCR'd track was stored: its log line now opens the evidence.
          setTraces((list) => list.map((t) => (t.kind === 'ocr' && t.sessionId === data.live_session_id && t.track === data.payload.track ? { ...t, resultId: data.payload.result_id } : t)))
        } else if (type === 'alert') {
          const alert = { id: `${data.payload.result_id}-${data.payload.watchlist_id}`, ...data.payload }
          setTracks((list) => list.map((t) => (t.resultId === alert.result_id ? { ...t, alerted: true } : t)))
          setTraces((list) => list.map((t) => (t.resultId === alert.result_id ? { ...t, alerted: true } : t)))
          setAlerts((list) => [alert, ...list.filter((a) => a.id !== alert.id)].slice(0, 4))
          setTimeout(() => setAlerts((list) => list.filter((a) => a.id !== alert.id)), 12000)
          if (soundRef.current) beep()
        }
      },
    })
    return () => { cancelled = true; stop() }
  }, [selectedId])

  const act = async (action) => {
    setBusy(true)
    setError('')
    try { await action() } catch (actionError) { setError(actionError.message) } finally { setBusy(false) }
  }
  const active = Boolean(session && ACTIVE.includes(session.status))
  const state = sessionState(session)
  const restartText = autoRestartText(camera, active)
  // The OCR model of the running session, else the one "Bật phiên" would start with.
  const running = active ? findPipeline(pipelines, session.pipeline_id) : null
  const livePipelines = pipelines.filter(isLivePipeline)
  const next = !active && camera ? cameraPipeline(camera, pipelines) : null
  const picked = !active ? findPipeline(livePipelines, choice) : null
  const chosen = picked?.ready ? picked : next
  const model = running || chosen
  const start = () => act(async () => {
    let target = camera
    // A model picked here becomes the camera's model, so 24/7 restarts keep using it.
    if (chosen && chosen.id !== next?.id) {
      target = await setCameraPipeline(camera, chosen.id)
      replaceCamera(target)
    }
    const started = await startSession(target)
    setSession(started)
    // The previous session's plates leave the feed; it fills with the new session's.
    setTracks([])
    setFeedSession(started)
    setChoice(null)
  })

  const tabs = camera ? [
    { value: 'feed', label: 'Biển số mới', count: tracks.length || undefined },
    { value: 'history', label: 'Lịch sử' },
    ...(hasRecording ? [{ value: 'recording', label: 'Bản ghi' }] : []),
    { value: 'pipeline', label: 'Quá trình xử lý' },
    { value: 'settings', label: 'Cài đặt camera' },
  ] : []
  const currentTab = tabs.some((item) => item.value === tab) ? tab : 'feed'

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-4 py-3 md:px-6">
        <h1 className="text-xl font-semibold text-slate-900">Camera live</h1>
        <div className="order-last w-full sm:order-none sm:w-72">
          <label htmlFor="live-plate" className="sr-only">Biển số cần tìm</label>
          <PlateInput id="live-plate" ref={plateRef} value={plate} onChange={(value) => setPlate(cleanPlateInput(value))} placeholder="Tìm biển số…" title="Tìm một biển trên camera này và các cách đọc khác của nó (ký tự model hay nhầm: 6/8, I/T, H/M…); các biển đó được tô nổi trong danh sách. Phím tắt: /" />
        </div>
        <span className="flex-1" />
        <Button icon="bell" onClick={() => setWatching(true)}>Danh sách theo dõi{watchCount ? ` (${watchCount})` : ''}</Button>
        <Button variant="primary" icon="add" onClick={() => setAdding(true)}>Thêm camera</Button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <CameraList cameras={cameras} selectedId={selectedId} onSelect={selectCamera} onAdd={() => setAdding(true)} loading={loading && !cameras.length} error={loadError} onRetry={load} />

        <section aria-label={camera ? `Camera ${camera.name}` : 'Camera'} className="min-h-0 min-w-0 flex-1 lg:overflow-y-auto">
          {!camera ? (
            !loading && cameras.length > 0 && <EmptyState icon="videocam" title="Chọn một camera ở bên trái" />
          ) : (
            <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 md:px-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold text-slate-900" title={camera.name}>{camera.name}</h2>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                    <Badge tone={state.tone} dot>{state.label}</Badge>
                    <span>{SOURCE[camera.source_type] || 'Luồng'}</span>
                    {model && (active || livePipelines.length < 2) && <span title={`${running ? 'Phiên đang chạy dùng' : 'Bật phiên sẽ dùng'} ${model.name}`}>· OCR {modelLabel(model)}</span>}
                    {camera.always_on && <span>· chạy 24/7</span>}
                    {session?.stats?.sampling_scale < 1 && <span title="Nhiều camera dùng chung GPU nên mỗi camera được xử lý ít khung hình hơn">· chia GPU ×{session.stats.sampling_scale}</span>}
                    {stream && stream !== 'open' && <span>· {stream === 'connecting' ? 'đang kết nối luồng sự kiện…' : 'mất luồng sự kiện, đang thử lại'}</span>}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {active ? (
                    <Button icon="pause" loading={busy} disabled={session.status === 'stopping'} onClick={() => act(async () => { setSession(await stopSession(session.id)); await load() })}>Dừng phiên</Button>
                  ) : (
                    <>
                      {livePipelines.length > 1 && (
                        <Select
                          aria-label="Model nhận diện cho phiên"
                          title={chosen ? `Phiên sẽ dùng ${chosen.name}. Model chọn ở đây được lưu cho camera, kể cả khi chạy 24/7.` : undefined}
                          value={chosen?.id ?? ''}
                          disabled={busy}
                          onChange={(event) => setChoice(event.target.value)}
                          className="w-auto max-w-[14rem]"
                        >
                          {livePipelines.map((pipeline) => (
                            <option key={pipeline.id} value={pipeline.id} disabled={!pipeline.ready}>{pipelineOption(pipeline, pipelines)}</option>
                          ))}
                        </Select>
                      )}
                      <Button variant="primary" icon="play_arrow" loading={busy} onClick={start}>Bật phiên</Button>
                    </>
                  )}
                  <Menu
                    label="Tuỳ chọn camera"
                    items={[
                      { label: 'Chạy 24/7', checked: Boolean(camera.always_on), hint: 'Tự bật lại phiên khi máy chủ khởi động hoặc luồng bị ngắt', disabled: busy, onClick: () => act(async () => replaceCamera(await setAlwaysOn(camera, !camera.always_on))) },
                      camera.source_type === 'media' && { label: 'Phát lặp lại', checked: Boolean(camera.replay_loop), disabled: busy, onClick: () => act(async () => replaceCamera(await updateCamera(camera.id, { loop: !camera.replay_loop }))) },
                      { label: 'Âm báo khi khớp danh sách theo dõi', checked: sound, onClick: () => setSound((value) => !value) },
                      { label: 'Cài đặt camera…', icon: 'settings', onClick: () => setTab('settings') },
                    ]}
                  />
                </div>
              </div>

              {session?.status === 'queued' && <Notice tone="warning">Đang chờ GPU: một video tải lên đang được phân tích, hoặc đã đủ số camera chạy cùng lúc. Phiên tự bắt đầu khi có chỗ.</Notice>}
              {session?.error_code && !active && <Notice tone="danger" title="Phiên trước kết thúc vì lỗi">{SESSION_ERRORS[session.error_code] || translateDetail(session.error_message) || session.error_code}</Notice>}
              {restartText && <Notice tone="warning" title="Camera 24/7 đang chờ tự bật lại">{restartText}</Notice>}
              {error && <Notice tone="danger" title="Không thực hiện được">{error}</Notice>}

              <LivePlayer camera={camera} running={active} session={session} />
              <StatsRow session={session} />

              {searched && (
                <SimilarResults key={searched} plate={searched} cameraId={camera.id} replay={isReplay(camera)} refresh={refresh} onLoaded={setSummary} onSearch={setPlate} />
              )}

              <div>
                <Tabs label="Thông tin camera" tabs={tabs} value={currentTab} onChange={setTab} className="mb-4" />
                {currentTab === 'feed' && !active && feedSession && tracks.length > 0 && (
                  <Notice className="mb-3" title="Kết quả của phiên trước">
                    {formatNumber(tracks.length)} biển gần nhất của phiên {feedSession.started_at ? `bắt đầu ${formatDateTime(feedSession.started_at)}` : 'trước'}
                    {feedSession.finished_at ? `, kết thúc ${formatDateTime(feedSession.finished_at)}` : ''}. Bật phiên mới thì danh sách chỉ hiện biển của phiên mới.
                  </Notice>
                )}
                {currentTab === 'feed' && (
                  <LiveFeed
                    emptyText={active ? 'Đang chờ biển số đầu tiên…' : 'Bật phiên để bắt đầu nhận diện.'}
                    emptyAction={!active && <Button variant="primary" icon="play_arrow" loading={busy} onClick={start}>Bật phiên</Button>}
                    isHighlighted={isHighlighted}
                    matchOf={matchOf}
                    onRecording={hasRecording ? openRecording : undefined}
                    onSearch={setPlate}
                    replay={isReplay(camera)}
                    cameraId={camera.id}
                    tracks={tracks}
                  />
                )}
                {currentTab === 'history' && <History camera={camera} isHighlighted={isHighlighted} key={`${camera.id}-${target}`} matchOf={matchOf} onRecording={hasRecording ? openRecording : undefined} onSearch={setPlate} plate={target} />}
                {currentTab === 'recording' && <Recording at={recordingAt} camera={camera} key={`${camera.id}-${recordingAt || ''}`} />}
                {currentTab === 'pipeline' && <PipelineView active={active} session={session} traces={traces} />}
                {currentTab === 'settings' && <CameraSettings camera={camera} cameras={cameras} active={active} session={session} pipelines={pipelines} key={camera.id} onSaved={replaceCamera} onDeleted={() => { selectCamera(null); load() }} />}
              </div>
            </div>
          )}
        </section>
      </div>

      <AddCameraModal open={adding} onClose={() => setAdding(false)} cameras={cameras} onCreated={(created) => { setAdding(false); setCameras((list) => [created, ...list]); selectCamera(created) }} />
      <WatchlistDrawer open={watching} onClose={() => setWatching(false)} onCount={setWatchCount} />
      <Alerts alerts={alerts} onDismiss={(id) => setAlerts((list) => list.filter((alert) => alert.id !== id))} />
    </div>
  )
}

export default LivePage

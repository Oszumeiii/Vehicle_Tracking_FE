import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { confidenceLabels, evidenceUrl, listCameras, plateJourney } from '../api/live.js'
import { TrackEvidence } from '../features/live/LiveFeed'
import { CameraMap, MapFallback } from '../components/LocationEditor.jsx'
import { VideoSources } from '../components/VideoSources.jsx'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { BRAZIL_TZ, TIME_ZONES, cleanPlate, formatGap, headingText, legText, legWarning, matchText, zonedClock, zonedTime } from '../lib/journey.js'
import { Badge, Button, Checkbox, Drawer, EmptyState, ErrorState, Notice, Page, PlateBadge, PlateInput, Select, SkeletonList, Toolbar, cx } from '../ui'

// Whole history by default: uploaded footage is often older than a day.
const RANGES = [
  ['all', 'Toàn bộ thời gian', null],
  ['24h', '24 giờ qua', 24],
  ['7d', '7 ngày qua', 24 * 7],
  ['30d', '30 ngày qua', 24 * 30],
]
const SOURCES = [
  ['all', 'Camera live và video'],
  ['live', 'Chỉ camera live'],
  ['upload', 'Chỉ video tải lên'],
]

function CropThumb({ detectionId }) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    if (!detectionId) return undefined
    let url = null
    let cancelled = false
    evidenceUrl(`/api/v2/detections/${detectionId}/artifacts/crop`).then((value) => {
      url = value
      if (cancelled && value) URL.revokeObjectURL(value)
      else setSrc(value)
    }).catch(() => {})
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url) }
  }, [detectionId])
  return (
    <span className="flex aspect-[3/1] w-20 shrink-0 items-center justify-center overflow-hidden rounded bg-slate-100">
      {src && <img alt="" src={src} className="h-full w-full object-contain" />}
    </span>
  )
}

function Stop({ point, index, flagged, selected, onOpen, query, timeZone }) {
  const place = point.camera.location
  const match = matchText(query, point.plate, point.match_distance, point.match_reason, point.match_probability)
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cx(
        'flex w-full items-start gap-3 rounded-lg border bg-white p-3 text-left transition-colors hover:border-slate-400',
        flagged ? 'border-red-300' : selected ? 'border-blue-600' : 'border-slate-200',
      )}
    >
      <span className={cx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white', flagged ? 'bg-red-600' : 'bg-blue-600')}>{index + 1}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-base text-slate-900">
          <span className="font-medium">{point.camera.name}</span>
          {place?.name && <span className="text-slate-500"> · {place.name}</span>}
        </span>
        <span className="text-sm text-slate-500 tabular">
          {zonedClock(point.first_seen, timeZone)}
          {point.last_seen !== point.first_seen && ` → ${zonedTime(point.last_seen, timeZone)}`}
          {' · '}{point.reads} lần đọc
          {place?.heading !== null && place?.heading !== undefined && ` · hướng ${headingText(place.heading)}`}
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          <PlateBadge plate={point.plate} size="sm" />
          {point.source === 'upload' && <Badge>Video tải lên</Badge>}
          {match ? <Badge tone="warning">{match}</Badge> : null}
          {point.confidence_status && point.confidence_status !== 'readable' && <Badge>{confidenceLabels[point.confidence_status] || point.confidence_status}</Badge>}
          {point.review_status !== 'pending' && <Badge tone="info">Đã duyệt</Badge>}
          {!place && <Badge tone="warning">{point.source === 'upload' ? 'Video chưa có vị trí' : 'Camera chưa đặt vị trí'}</Badge>}
        </span>
      </span>
      <CropThumb detectionId={point.primary_detection_id} />
    </button>
  )
}

/** Hành trình: every sighting of a plate across cameras and uploads, in time order and on a map. */
export function JourneyPage() {
  const [params, setParams] = useSearchParams()
  const plate = cleanPlate(params.get('plate'))
  const fuzzy = params.get('fuzzy') === '1'
  const range = RANGES.find(([key]) => key === params.get('range')) || RANGES[0]
  const sources = SOURCES.find(([key]) => key === params.get('sources'))?.[0] || 'all'
  const [timeZone, setTimeZone] = useState(BRAZIL_TZ)
  const clock = (iso) => zonedClock(iso, timeZone)
  const [input, setInput] = useState(plate)
  const [shownPlate, setShownPlate] = useState(plate)
  const [cameras, setCameras] = useState([])
  // The answer to one request (key): a journey or an error.
  const [result, setResult] = useState({ key: '', journey: null, error: null })
  const [opened, setOpened] = useState(null)
  const [selected, setSelected] = useState(null)
  const [retry, setRetry] = useState(0)
  const [videosOpen, setVideosOpen] = useState(false)

  // A plate from the URL (link or back button) fills the box.
  if (plate !== shownPlate) {
    setShownPlate(plate)
    setInput(plate)
  }
  useEffect(() => { listCameras().then(setCameras).catch(() => setCameras([])) }, [])
  const key = plate ? JSON.stringify([plate, fuzzy, range[0], sources, retry]) : ''
  useEffect(() => {
    if (!key) return undefined
    let cancelled = false
    const hours = range[2]
    plateJourney(plate, { fuzzy, sources, from: hours ? new Date(Date.now() - hours * 3600_000) : undefined })
      .then((data) => !cancelled && setResult({ key, journey: data, error: null }))
      .catch((loadError) => !cancelled && setResult({ key, journey: null, error: loadError }))
    return () => { cancelled = true }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps -- key covers plate, fuzzy, range, sources and retry
  const current = key && result.key === key ? result : null
  const journey = current?.journey || null
  const error = current?.error || null
  const loading = Boolean(key) && !current

  const update = (changes) => {
    const next = new URLSearchParams(params)
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    setParams(next)
    setSelected(null)
  }
  const submit = (event) => {
    event.preventDefault()
    update({ plate: cleanPlate(input) })
  }

  const points = journey?.points || []
  const legs = journey?.legs || []
  const flagged = (index) => Boolean(legs[index - 1]?.implausible || legs[index]?.implausible)
  const stops = points.map((point, index) => ({ ...point, flagged: flagged(index) }))
  const summary = journey?.summary
  const located = cameras.some((camera) => camera.location)

  return (
    <Page
      title="Hành trình"
      description="Các lần một biển số xuất hiện trên camera live và video tải lên, theo thời gian và trên bản đồ. Chặng đi nhanh bất thường được đánh dấu đỏ."
      wide
      actions={<Button icon="video_library" onClick={() => setVideosOpen(true)}>Thời điểm & vị trí video</Button>}
    >
      <form onSubmit={submit} role="search" aria-label="Truy vết biển số">
        <Toolbar className="mb-4">
          <div className="w-full sm:w-72">
            <label htmlFor="journey-plate" className="sr-only">Biển số</label>
            <PlateInput id="journey-plate" value={input} onChange={setInput} placeholder="VD: ABC1D23 hoặc ABC-1234" />
          </div>
          <Select aria-label="Khoảng thời gian" className="w-auto" value={range[0]} onChange={(e) => update({ range: e.target.value === 'all' ? '' : e.target.value })}>
            {RANGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Select aria-label="Nguồn" className="w-auto" value={sources} onChange={(e) => update({ sources: e.target.value === 'all' ? '' : e.target.value })}>
            {SOURCES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Select aria-label="Múi giờ hiển thị" className="w-auto" value={timeZone} onChange={(e) => setTimeZone(e.target.value)}>
            {TIME_ZONES.map((zone) => <option key={zone.id} value={zone.id}>{zone.label}</option>)}
          </Select>
          <Checkbox
            label="Gần đúng"
            hint="Tìm cả biển đọc sai 1–2 ký tự dễ nhầm (0/D, 8/B, 5/S, 1/I, 2/Z, 6/G) và biển cũ ↔ Mercosul của cùng xe (ABC1234 ~ ABC1C34)"
            checked={fuzzy}
            onChange={(e) => update({ fuzzy: e.target.checked ? '1' : '' })}
          />
          <Button type="submit" variant="primary" icon="route" disabled={!cleanPlate(input)}>Truy vết</Button>
        </Toolbar>
      </form>

      {error && <ErrorState error={error} onRetry={() => setRetry((n) => n + 1)} />}

      {summary && (
        <Notice tone={summary.implausible_legs > 0 ? 'warning' : summary.sightings ? 'info' : 'neutral'} className="mb-4">
          {summary.sightings ? (
            <>
              Biển <span className="font-mono font-medium">{journey.plate}</span>: {summary.sightings} lượt qua {summary.cameras} nguồn, từ {clock(summary.first_seen)} đến {clock(summary.last_seen)}
              {' '}({formatGap((Date.parse(summary.last_seen) - Date.parse(summary.first_seen)) / 1000)}).
              {summary.plates.length > 1 && <> Gộp các cách đọc: {summary.plates.join(', ')}.</>}
              {summary.implausible_legs > 0 && <strong className="font-medium"> {summary.implausible_legs} chặng bất thường (trên {summary.max_speed_kmh} km/h hoặc trùng thời gian): có thể là biển giả hoặc đọc sai.</strong>}
              {summary.truncated && <> Chỉ hiện {summary.sightings} lượt đầu; hãy thu hẹp khoảng thời gian.</>}
            </>
          ) : (
            <>Không thấy biển <span className="font-mono">{journey.plate}</span> ({range[1].toLowerCase()}).{!fuzzy && ' Thử bật "Gần đúng".'}</>
          )}
          {summary.undated_upload_results > 0 && (
            <> Còn {summary.undated_upload_results} kết quả trong video chưa khai thời điểm quay. <button type="button" onClick={() => setVideosOpen(true)} className="font-medium underline underline-offset-2">Khai báo ngay</button>.</>
          )}
        </Notice>
      )}

      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        <section aria-label="Dòng thời gian" className="flex min-w-0 flex-col xl:w-[26rem] xl:shrink-0">
          {!plate ? (
            <div className="rounded-lg border border-slate-200 bg-white"><EmptyState icon="search" title="Nhập một biển số" description="Hệ thống ghép các lần xe đi qua camera và video theo thời gian." /></div>
          ) : loading ? (
            <SkeletonList rows={4} />
          ) : journey && !points.length ? (
            <div className="rounded-lg border border-slate-200 bg-white"><EmptyState icon="location_off" title="Không có lượt nào" /></div>
          ) : (
            <ol className="flex flex-col xl:max-h-[calc(100dvh-16rem)] xl:overflow-y-auto xl:pr-1">
              {points.map((point, index) => (
                <li key={`${point.sighting_id}-${index}`}>
                  <Stop flagged={flagged(index)} selected={selected === index} index={index} onOpen={() => { setSelected(index); setOpened(point) }} point={point} query={journey.plate} timeZone={timeZone} />
                  {legs[index] && (
                    <div className={cx('my-1 ml-6 border-l-2 border-dashed py-1.5 pl-5 text-sm', legs[index].implausible ? 'border-red-300 text-red-700' : 'border-slate-300 text-slate-500')}>
                      {legText(legs[index])}
                      {legs[index].implausible && <span className="mt-0.5 flex items-center gap-1 font-medium"><MaterialIcon name="error" className="text-[14px]" />{legWarning(legs[index])}</span>}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>

        <section aria-label="Bản đồ" className="min-w-0 flex-1">
          <Suspense fallback={<MapFallback height={560} />}>
            <CameraMap cameras={cameras} height={560} label="Bản đồ hành trình" onStopClick={(index) => { setSelected(index); setOpened(points[index]) }} stops={stops} />
          </Suspense>
          {!located && <p className="mt-2 text-sm text-slate-500">Chưa camera nào có vị trí. Đặt vị trí ở trang Camera live → Cài đặt camera.</p>}
        </section>
      </div>

      <Drawer open={videosOpen} onClose={() => setVideosOpen(false)} width="lg" title="Thời điểm & vị trí video" description="Kết quả của một video chỉ vào hành trình khi biết khung hình đầu được quay lúc nào. Video từ camera Brazil nên nhập theo giờ Brasília.">
        <VideoSources cameras={cameras} onChanged={() => setRetry((n) => n + 1)} timeZone={timeZone} />
      </Drawer>

      {opened && (
        <TrackEvidence
          onClose={() => setOpened(null)}
          track={{ resultId: opened.result_id, text: opened.plate, status: opened.confidence_status, capturedFrom: opened.first_seen }}
        />
      )}
    </Page>
  )
}

export default JourneyPage

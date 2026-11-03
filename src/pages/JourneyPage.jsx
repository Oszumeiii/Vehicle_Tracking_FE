import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { confidenceLabels, evidenceUrl, listCameras, plateJourney } from '../api/live.js'
import { TrackEvidence } from '../components/LiveFeed.jsx'
import { CameraMap, MapFallback } from '../components/LocationEditor.jsx'
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader } from '../ui'
import { cleanPlate, distanceText, formatGap, headingText, legText, legWarning } from '../lib/journey.js'

const RANGES = [
  ['24h', '24 giờ qua', 24],
  ['7d', '7 ngày qua', 24 * 7],
  ['30d', '30 ngày qua', 24 * 30],
  ['all', 'Toàn bộ', null],
]

const clock = (iso) => new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit' })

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
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [detectionId])
  return src ? <img alt="Ảnh biển số" className="journey-crop" src={src} /> : <span className="journey-crop empty" />
}

function Stop({ point, index, flagged, onOpen }) {
  const place = point.camera.location
  return (
    <button className={`journey-stop ${flagged ? 'flagged' : ''}`} onClick={onOpen} type="button">
      <span className="journey-index">{index + 1}</span>
      <span className="journey-stop-body">
        <span className="journey-stop-title">
          <strong>{point.camera.name}</strong>
          {place?.name && <span> · {place.name}</span>}
        </span>
        <span className="journey-stop-meta">
          {clock(point.first_seen)}
          {point.last_seen !== point.first_seen && ` → ${new Date(point.last_seen).toLocaleTimeString('vi-VN')}`}
          {' · '}{point.reads} lần đọc
          {place?.heading !== null && place?.heading !== undefined && ` · hướng ${headingText(place.heading)}`}
        </span>
        <span className="journey-stop-badges">
          <span className="journey-plate">{point.plate}</span>
          {point.match_distance ? <Badge tone="warning">{distanceText(point.match_distance)}</Badge> : null}
          {point.confidence_status && <Badge tone={point.confidence_status === 'readable' ? 'success' : 'neutral'}>{confidenceLabels[point.confidence_status] || point.confidence_status}</Badge>}
          {point.review_status !== 'pending' && <Badge tone="info">Đã duyệt</Badge>}
          {!place && <Badge>Camera chưa đặt vị trí</Badge>}
        </span>
      </span>
      <CropThumb detectionId={point.primary_detection_id} />
    </button>
  )
}

export function JourneyPage() {
  const [params, setParams] = useSearchParams()
  const plate = cleanPlate(params.get('plate'))
  const fuzzy = params.get('fuzzy') === '1'
  const range = RANGES.find(([key]) => key === params.get('range')) || RANGES[0]
  const [input, setInput] = useState(plate)
  const [shownPlate, setShownPlate] = useState(plate)
  const [cameras, setCameras] = useState([])
  // The answer to one request (key): a journey or an error.
  const [result, setResult] = useState({ key: '', journey: null, error: null })
  const [opened, setOpened] = useState(null)
  const [retry, setRetry] = useState(0)

  // A plate from the URL (link or back button) fills the box.
  if (plate !== shownPlate) {
    setShownPlate(plate)
    setInput(plate)
  }
  useEffect(() => {
    listCameras().then(setCameras).catch(() => setCameras([]))
  }, [])
  const key = plate ? JSON.stringify([plate, fuzzy, range[0], retry]) : ''
  useEffect(() => {
    if (!key) return undefined
    let cancelled = false
    const hours = range[2]
    plateJourney(plate, { fuzzy, from: hours ? new Date(Date.now() - hours * 3600_000) : undefined })
      .then((data) => !cancelled && setResult({ key, journey: data, error: null }))
      .catch((loadError) => !cancelled && setResult({ key, journey: null, error: loadError }))
    return () => {
      cancelled = true
    }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps -- key covers plate, fuzzy, range and retry
  const current = key && result.key === key ? result : null
  const journey = current?.journey || null
  const error = current?.error || null
  const loading = Boolean(key) && !current

  const update = (changes) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next)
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

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-[#f8fafc]">
      <PageHeader description="Ghép các lần một biển số đi qua các camera theo thời gian, vẽ đường đi trên bản đồ và cảnh báo chặng vô lý." icon="route" title="Truy vết hành trình" />

      <form className="journey-form" onSubmit={submit}>
        <input aria-label="Biển số" className="journey-input" onChange={(e) => setInput(e.target.value.toUpperCase())} placeholder="Nhập biển số, ví dụ 43A-123.45" value={input} />
        <select aria-label="Khoảng thời gian" onChange={(e) => update({ range: e.target.value === '24h' ? '' : e.target.value })} value={range[0]}>
          {RANGES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <label className="journey-toggle" title="Tìm cả biển bị đọc sai 1–2 ký tự dễ nhầm (0/D, 8/B, 5/S, 1/I, 2/Z, 6/G)">
          <input checked={fuzzy} onChange={(e) => update({ fuzzy: e.target.checked ? '1' : '' })} type="checkbox" />
          Gần đúng
        </label>
        <Button disabled={!cleanPlate(input)} icon="route" type="submit">Truy vết</Button>
      </form>

      {error && <ErrorState error={error} onRetry={() => setRetry((n) => n + 1)} />}

      {summary && (
        <p className="journey-summary" role="status">
          {summary.sightings
            ? <>Biển <b>{journey.plate}</b>: {summary.sightings} lượt qua {summary.cameras} camera, từ {clock(summary.first_seen)} đến {clock(summary.last_seen)}
              {' '}({formatGap((Date.parse(summary.last_seen) - Date.parse(summary.first_seen)) / 1000)}).
              {summary.plates.length > 1 && <> Gộp các cách đọc: {summary.plates.join(', ')}.</>}
              {summary.implausible_legs > 0 && <span className="journey-warning"> {summary.implausible_legs} chặng vô lý (trên {summary.max_speed_kmh} km/h hoặc trùng thời gian): có thể là biển giả hoặc đọc sai.</span>}
              {summary.truncated && <> Chỉ hiện {summary.sightings} lượt đầu; hãy thu hẹp khoảng thời gian.</>}</>
            : <>Không thấy biển <b>{journey.plate}</b> trên camera nào trong {range[1].toLowerCase()}.{!fuzzy && ' Thử bật "Gần đúng".'}</>}
        </p>
      )}

      <div className="journey-layout">
        <Card bodyClassName="p-0" className="journey-timeline" icon="timeline" title="Dòng thời gian">
          {!plate && <EmptyState description="Nhập một biển số để xem xe đã đi qua những camera nào." icon="search" title="Chưa chọn biển số" />}
          {plate && loading && <p className="live-muted p-4">Đang tải hành trình…</p>}
          {plate && !loading && journey && !points.length && <EmptyState icon="location_off" title="Không có lượt nào" />}
          <ol className="journey-list">
            {points.map((point, index) => (
              <li key={`${point.sighting_id}-${index}`}>
                <Stop flagged={flagged(index)} index={index} onOpen={() => setOpened(point)} point={point} />
                {legs[index] && (
                  <div className={`journey-leg ${legs[index].implausible ? 'implausible' : ''}`}>
                    <span>{legText(legs[index])}</span>
                    {legs[index].implausible && <b>⚠ {legWarning(legs[index])}</b>}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </Card>
        <Card bodyClassName="p-0" className="journey-map" icon="map" title="Bản đồ">
          <Suspense fallback={<MapFallback height={520} />}>
            <CameraMap cameras={cameras} height={520} label="Bản đồ hành trình" onStopClick={(index) => setOpened(points[index])} stops={stops} />
          </Suspense>
          {!cameras.some((camera) => camera.location) && (
            <p className="live-muted p-3">Chưa camera nào có vị trí. Đặt vị trí ở trang Camera live → tab "Vị trí".</p>
          )}
        </Card>
      </div>

      {opened && (
        <TrackEvidence
          onClose={() => setOpened(null)}
          track={{ resultId: opened.result_id, text: opened.plate, status: opened.confidence_status, capturedFrom: opened.first_seen }}
        />
      )}
    </div>
  )
}

export default JourneyPage

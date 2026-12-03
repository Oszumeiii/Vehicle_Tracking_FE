import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { plateSightings, similarPlates } from '../../api/live.js'
import { prepareSummary, seenText } from '../../lib/similar.js'
import { MaterialIcon } from '../../components/common/MaterialIcon'
import { Badge, Button, ErrorState, SkeletonList } from '../../ui'
import { LiveFeed } from './LiveFeed'
import { fromResult } from './CameraTabs'
import { PlateText, ReadingList } from './Readings'

/** The sightings of one plate on this camera, opened under its row. */
function Sightings({ plate, cameraId, replay, onSearch }) {
  const [state, setState] = useState({ rows: null, error: null })
  useEffect(() => {
    let cancelled = false
    plateSightings(plate, { cameraId })
      .then((page) => !cancelled && setState({ rows: page.items.map(fromResult), error: null }))
      .catch((error) => !cancelled && setState({ rows: null, error }))
    return () => { cancelled = true }
  }, [plate, cameraId])
  if (state.error) return <ErrorState compact error={state.error} />
  if (!state.rows) return <SkeletonList rows={2} />
  return (
    <div className="flex flex-col gap-2 pb-2">
      <LiveFeed tracks={state.rows} isHighlighted={() => false} emptyText="Không còn lượt nào của biển này." onSearch={onSearch} cameraId={cameraId} replay={replay} />
      <Link to={`/results?plate=${encodeURIComponent(plate)}&match=exact`} className="self-start text-sm text-blue-700 hover:underline">Xem trong trang Kết quả</Link>
    </div>
  )
}

/** "2 lượt · 19:02:28" as a button that opens the sightings, or "chưa thấy trên camera này". */
function Seen({ item, replay, open, onToggle }) {
  const text = seenText(item, { video: replay })
  if (!text) return <span className="text-slate-500">chưa thấy trên camera này</span>
  return (
    <button type="button" onClick={onToggle} aria-expanded={open} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium text-blue-700 hover:bg-blue-50">
      Đã thấy {text}
      <MaterialIcon name={open ? 'expand_less' : 'expand_more'} className="text-[16px]" />
    </button>
  )
}

/**
 * The search box's results on the Camera live page, on the camera being looked at only: the plate
 * itself, then the other ways it could have been read (characters the OCR models confuse most),
 * each said seen or not on this camera. onLoaded(summary) hands the prepared summary to the page
 * (to mark reads as they arrive); `refresh` changes reload it; onSearch(plate) searches another.
 */
export function SimilarResults({ plate, cameraId, replay = false, refresh = 0, onLoaded, onSearch }) {
  const [result, setResult] = useState({ key: '', data: null, error: null })
  const [open, setOpen] = useState(null)
  const key = JSON.stringify([plate, cameraId])
  useEffect(() => {
    let cancelled = false
    similarPlates(plate, { cameraId })
      .then((data) => {
        if (cancelled) return
        setResult({ key, data, error: null })
        onLoaded?.(prepareSummary(data))
      })
      .catch((error) => !cancelled && setResult({ key, data: null, error }))
    return () => { cancelled = true }
  }, [key, refresh]) // eslint-disable-line react-hooks/exhaustive-deps -- key covers plate and camera
  const current = result.key === key ? result : null
  const data = current?.data
  const toggle = (value) => () => setOpen(open === value ? null : value)
  const sightings = (value) => open === value && <Sightings plate={value} cameraId={cameraId} replay={replay} onSearch={onSearch} />
  return (
    <section aria-label={`Kết quả tìm biển ${plate}`} className="rounded-lg border border-slate-200 bg-white">
      <header className="border-b border-slate-200 px-3 py-2">
        <h3 className="text-base font-semibold text-slate-900">
          Kết quả tìm <span className="font-mono">{plate}</span> <span className="text-sm font-normal text-slate-500">trên camera này</span>
        </h3>
      </header>
      {current?.error ? (
        <ErrorState compact error={current.error} />
      ) : !data ? (
        <div className="p-3"><SkeletonList rows={2} /></div>
      ) : (
        <div className="flex flex-col">
          <div className="px-3 py-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <PlateText plate={plate} changes={[]} />
              {data.exact?.reads > 0 && <Badge tone="success">Khớp hoàn toàn</Badge>}
              <span className="text-sm sm:ml-auto">
                <Seen item={data.exact} replay={replay} open={open === plate} onToggle={toggle(plate)} />
              </span>
            </div>
            {sightings(plate)}
          </div>
          <div className="border-t border-slate-200 px-3 py-2">
            <p className="text-sm font-medium text-slate-700">
              <Badge tone="warning">Khớp gần đúng</Badge> <span className="font-normal text-slate-500">có thể đọc thành, đổi 1 ký tự mà model hay nhầm</span>
            </p>
            {plate.length < 5 ? (
              <p className="py-1.5 text-sm text-slate-500">Nhập đủ từ 5 ký tự để xem các cách đọc khác.</p>
            ) : data.variants.length === 0 ? (
              <p className="py-1.5 text-sm text-slate-500">Biển này không có ký tự nào model hay nhầm.</p>
            ) : (
              <ReadingList
                variants={data.variants}
                aside={(variant) => (
                  <>
                    <Seen item={variant} replay={replay} open={open === variant.plate} onToggle={toggle(variant.plate)} />
                    <Button size="sm" variant="ghost" icon="search" onClick={() => onSearch?.(variant.plate)} title={`Tìm ${variant.plate}`}>Tìm</Button>
                  </>
                )}
                below={(variant) => sightings(variant.plate)}
              />
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default SimilarResults

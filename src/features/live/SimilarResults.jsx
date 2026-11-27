import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { plateSightings, similarPlates } from '../../api/live.js'
import { formatNumber, formatRelative } from '../../lib/format'
import { changedPlaces, changesText, prepareSummary, similarTiers } from '../../lib/similar.js'
import { MaterialIcon } from '../../components/common/MaterialIcon'
import { ErrorState, SegmentedControl, SkeletonList } from '../../ui'
import { LiveFeed } from './LiveFeed'
import { fromResult } from './CameraTabs'

/** A plate with the characters it changes from the searched one highlighted. */
function PlateText({ plate, changes }) {
  const changed = changedPlaces(changes)
  return (
    <span className="font-mono text-base font-semibold tracking-wide text-slate-900">
      {[...plate].map((character, index) => (
        <span key={index} className={changed.has(index) ? 'rounded-sm bg-amber-200 px-px text-amber-950' : undefined}>{character}</span>
      ))}
    </span>
  )
}

/** "3 lượt · Cổng A, Cổng B · 2 phút trước" */
function seenText(item) {
  const where = item.cameras.map((camera) => camera.name)
  if (item.upload_reads) where.push(`${formatNumber(item.upload_reads)} lượt từ video tải lên`)
  return [`${formatNumber(item.reads)} lượt`, where.join(', '), item.last_seen ? formatRelative(item.last_seen) : null].filter(Boolean).join(' · ')
}

/** The sightings of one plate, opened under its row. */
function Sightings({ plate, cameraId, onSearch }) {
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
    <div className="flex flex-col gap-2">
      <LiveFeed tracks={state.rows} isHighlighted={() => false} emptyText="Không còn lượt nào của biển này." onSearch={onSearch} />
      <Link to={`/results?plate=${encodeURIComponent(plate)}&match=exact`} className="self-start text-sm text-blue-700 hover:underline">Xem trong trang Kết quả</Link>
    </div>
  )
}

function PlateRow({ item, open, onToggle, cameraId, onSearch }) {
  return (
    <li className="border-t border-slate-100 first:border-t-0">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-left hover:bg-slate-50">
        <PlateText plate={item.plate} changes={item.changes} />
        {item.changes.length > 0 && <span className="text-sm text-amber-800">{changesText(item.changes)}</span>}
        <span className="text-sm text-slate-500 sm:ml-auto">{seenText(item)}</span>
        <MaterialIcon name={open ? 'expand_less' : 'expand_more'} className="text-[18px] text-slate-400" />
      </button>
      {open && <div className="px-3 pb-3"><Sightings plate={item.plate} cameraId={cameraId} onSearch={onSearch} /></div>}
    </li>
  )
}

function Block({ title, hint, children, empty }) {
  const rows = (Array.isArray(children) ? children : [children]).flat().filter(Boolean)
  return (
    <div className="border-t border-slate-200 first:border-t-0">
      <p className="px-3 pt-2 text-sm font-medium text-slate-700">{title}{hint && <span className="font-normal text-slate-500"> · {hint}</span>}</p>
      {rows.length ? <ul>{rows}</ul> : <p className="px-3 pb-2 text-sm text-slate-500">{empty}</p>}
    </div>
  )
}

/**
 * Approximate search on the Camera live page: the searched plate and the plates read that
 * differ only in look-alike characters (I/1, B/8, 6/8...), one changed character first, two
 * apart. onLoaded(summary) hands the prepared summary to the page (to mark reads as they
 * arrive); `refresh` changes reload it; onSearch(plate) searches another plate.
 */
export function SimilarResults({ plate, cameraId, refresh = 0, onLoaded, onSearch }) {
  const [scope, setScope] = useState('all')
  const [result, setResult] = useState({ key: '', data: null, error: null })
  const [open, setOpen] = useState(null)
  const [more, setMore] = useState(false)
  const camera = scope === 'camera' ? cameraId : undefined
  const key = JSON.stringify([plate, camera])
  useEffect(() => {
    let cancelled = false
    similarPlates(plate, { cameraId: camera })
      .then((data) => {
        if (cancelled) return
        setResult({ key, data, error: null })
        onLoaded?.(prepareSummary(data))
      })
      .catch((error) => !cancelled && setResult({ key, data: null, error }))
    return () => { cancelled = true }
  }, [key, refresh]) // eslint-disable-line react-hooks/exhaustive-deps -- key covers plate and scope
  const current = result.key === key ? result : null
  const data = current?.data
  const tiers = similarTiers(data?.similar)
  const row = (item) => (
    <PlateRow key={item.plate} item={item} open={open === item.plate} onToggle={() => setOpen(open === item.plate ? null : item.plate)} cameraId={camera} onSearch={onSearch} />
  )
  return (
    <section aria-label={`Kết quả tìm biển ${plate}`} className="rounded-lg border border-slate-200 bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2">
        <h3 className="text-base font-semibold text-slate-900">Kết quả tìm <span className="font-mono">{plate}</span></h3>
        <SegmentedControl
          size="sm"
          label="Phạm vi tìm"
          value={scope}
          onChange={(next) => { setScope(next); setOpen(null) }}
          options={[{ value: 'all', label: 'Mọi camera' }, { value: 'camera', label: 'Camera này' }]}
        />
      </header>
      {current?.error ? (
        <ErrorState compact error={current.error} />
      ) : !data ? (
        <div className="p-3"><SkeletonList rows={2} /></div>
      ) : (
        <div className="flex flex-col pb-1">
          <Block title="Khớp chính xác" empty={`Chưa thấy biển này${scope === 'camera' ? ' trên camera này' : ''}.`}>
            {data.exact && row(data.exact)}
            {tiers.same.map(row)}
          </Block>
          {plate.length < 5 ? (
            <p className="border-t border-slate-200 px-3 py-2 text-sm text-slate-500">Nhập đủ từ 5 ký tự để tìm cả biển gần giống.</p>
          ) : (
            <>
              <Block title="Xấp xỉ, lệch 1 ký tự dễ nhầm" hint="có thể là cùng xe bị đọc khác" empty="Không có biển nào chỉ lệch 1 ký tự dễ nhầm.">
                {tiers.one.map(row)}
              </Block>
              {tiers.more.length > 0 && (more ? (
                <Block title="Lệch 2 ký tự" hint="ít chắc hơn">{tiers.more.map(row)}</Block>
              ) : (
                <button type="button" onClick={() => setMore(true)} className="flex items-center gap-1 border-t border-slate-200 px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50">
                  <MaterialIcon name="expand_more" className="text-[18px]" />
                  Lệch 2 ký tự (ít chắc hơn): {formatNumber(tiers.more.length)} biển
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </section>
  )
}

export default SimilarResults

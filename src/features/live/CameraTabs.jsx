import { useCallback, useEffect, useState } from 'react'
import { addWatch, cameraResults, deleteCamera, listWatchlist, recordingCoverage, recordingPath, removeWatch, setCameraLocation, setCameraPipeline, videoSrc } from '../../api/live.js'
import { LocationEditor } from '../../components/LocationEditor.jsx'
import ZoneEditor from '../../components/ZoneEditor.jsx'
import { locationBody } from '../../lib/journey.js'
import { cameraPipeline, defaultLivePipeline, findPipeline, isLivePipeline } from '../../lib/pipelines.js'
import { formatClock } from '../../lib/format'
import { Button, ConfirmDialog, Drawer, EmptyState, ErrorState, Field, Input, Notice, PlateBadge, PlateInput, Select, SkeletonList, useToast } from '../../ui'
import { LiveFeed } from './LiveFeed'

export const fromResult = (row) => ({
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

const toLocalInput = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19)

/** The camera's rolling recording: what is still kept, and two minutes around a chosen time. */
export function Recording({ camera, at }) {
  const [spans, setSpans] = useState(null)
  const [error, setError] = useState('')
  const [moment, setMoment] = useState(at ? toLocalInput(new Date(at)) : '')
  const [src, setSrc] = useState('')
  const play = useCallback((value, list) => {
    if (!value) return
    const center = new Date(value).getTime()
    const span = list?.find((item) => Date.parse(item.from) <= center && Date.parse(item.to) >= center)
    if (!span) { setSrc(''); setError('Thời điểm này không còn trong bản ghi.'); return }
    setError('')
    const from = new Date(Math.max(Date.parse(span.from), center - 60000)).toISOString()
    const to = new Date(Math.min(Date.parse(span.to), center + 60000)).toISOString()
    setSrc(videoSrc(recordingPath(camera.id, from, to)))
  }, [camera.id])
  useEffect(() => {
    recordingCoverage(camera.id)
      .then((items) => {
        setSpans(items)
        if (at) play(toLocalInput(new Date(at)), items)
        else if (items.length) setMoment(toLocalInput(new Date(Date.parse(items[items.length - 1].to) - 120000)))
      })
      .catch((loadError) => setError(loadError.message))
  }, [camera.id, at, play])

  if (!spans && !error) return <SkeletonList rows={2} />
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-slate-500">
        Camera được ghi liên tục và giữ trong vài giờ gần nhất.{' '}
        {spans?.length ? `Còn ${spans.length} khoảng: ${spans.map((s) => `${formatClock(s.from)}–${formatClock(s.to)}`).join(', ')}.` : 'Chưa có bản ghi nào.'}
      </p>
      <form onSubmit={(event) => { event.preventDefault(); play(moment, spans) }} className="flex flex-wrap items-end gap-2">
        <Field label="Thời điểm cần xem" className="w-full sm:w-64">
          {(props) => <Input {...props} type="datetime-local" step="1" value={moment} onChange={(event) => setMoment(event.target.value)} />}
        </Field>
        <Button type="submit" variant="primary" icon="play_arrow" disabled={!spans?.length}>Xem 2 phút quanh mốc</Button>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {src && <video autoPlay controls muted key={src} src={src} className="aspect-video w-full rounded-lg bg-slate-900" />}
    </div>
  )
}

/** Sightings stored for the camera (plates grouped over a few minutes), optionally for one plate. */
export function History({ camera, plate, isHighlighted, onRecording }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let cancelled = false
    cameraResults(camera.id, { plate, sightings: true, limit: 60 })
      .then((page) => !cancelled && setRows(page.items.map(fromResult)))
      .catch((loadError) => !cancelled && setError(loadError))
    return () => { cancelled = true }
  }, [camera.id, plate, retry])
  if (error) return <ErrorState compact error={error} onRetry={() => { setError(null); setRetry((n) => n + 1) }} />
  if (!rows) return <SkeletonList rows={3} />
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-slate-500">{plate ? <>Các lượt của biển <span className="font-mono">{plate}</span></> : 'Các lượt xe đã ghi nhận'}. Mỗi ô gộp các lần đọc cùng một biển trong vài phút.</p>
      <LiveFeed emptyText={plate ? `Camera này chưa thấy biển ${plate}.` : 'Chưa có kết quả nào.'} isHighlighted={isHighlighted} onRecording={onRecording} tracks={rows} />
    </div>
  )
}

/**
 * The pipeline (detector + OCR model) the camera runs: its auto_settings.pipeline_id, used by
 * "Bật phiên" and by the worker's 24/7 restarts. A running session keeps the model it began with.
 */
function PipelineChoice({ camera, pipelines, session, active, onSaved }) {
  const toast = useToast()
  const live = pipelines.filter(isLivePipeline)
  const fallback = defaultLivePipeline(pipelines)
  const storedId = camera.auto_settings?.pipeline_id
  const own = findPipeline(pipelines, storedId)
  const next = cameraPipeline(camera, pipelines)
  // Untouched, the picker shows what the next session runs (the list may arrive after mount).
  const [choice, setChoice] = useState(null)
  const value = choice ?? next?.id ?? ''
  const [saving, setSaving] = useState(false)
  const running = active ? findPipeline(pipelines, session?.pipeline_id) : null
  const save = async () => {
    setSaving(true)
    try {
      onSaved(await setCameraPipeline(camera, value))
      toast.success('Đã lưu model nhận diện. Áp dụng từ lần bật phiên tiếp theo.')
    } catch (error) { toast.error(error) } finally { setSaving(false) }
  }
  if (!pipelines.length) return <p className="text-sm text-slate-500">Đang tải danh sách model…</p>
  if (!live.length) return <Notice tone="warning">Máy chủ chưa có pipeline nhận diện video nào cho camera live.</Notice>
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Select aria-label="Model nhận diện" className="min-w-0 sm:flex-1" value={value} disabled={saving} onChange={(event) => setChoice(event.target.value)}>
          {live.map((pipeline) => (
            <option key={pipeline.id} value={pipeline.id} disabled={!pipeline.ready}>
              {pipeline.name}{pipeline === fallback ? ' (mặc định)' : ''}{pipeline.ready ? '' : ' (chưa sẵn sàng)'}
            </option>
          ))}
        </Select>
        <Button variant="primary" icon="save" loading={saving} disabled={!value || value === (own?.id ?? next?.id)} onClick={save}>Lưu model</Button>
      </div>
      {storedId && !own && fallback && <Notice tone="warning" className="mt-3">Model đã lưu cho camera ({storedId}) không còn trên máy chủ; bật phiên sẽ dùng {fallback.name}.</Notice>}
      {own && !own.ready && fallback && <Notice tone="warning" className="mt-3">{own.name} đang chưa sẵn sàng{own.unavailable_reason ? ` (${own.unavailable_reason})` : ''}; bật phiên sẽ dùng {fallback.name}.</Notice>}
      {running && running.id !== next?.id && <Notice className="mt-3">Phiên đang chạy vẫn dùng {running.name}. Dừng rồi bật lại phiên để đổi sang model mới.</Notice>}
    </>
  )
}

/** Recognition model, exclude zones, location on the map and deleting the camera. */
export function CameraSettings({ camera, cameras, active, session, pipelines = [], onSaved, onDeleted }) {
  const toast = useToast()
  const [value, setValue] = useState(camera.location ? { ...camera.location, name: camera.location.name || '' } : null)
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const body = locationBody(value)
  const saveLocation = async (location) => {
    setSaving(true)
    try {
      onSaved(await setCameraLocation(camera.id, location))
      if (!location) setValue(null)
      toast.success(location ? 'Đã lưu vị trí camera.' : 'Đã xóa vị trí camera.')
    } catch (error) { toast.error(error) } finally { setSaving(false) }
  }
  const remove = async () => {
    setDeleting(true)
    try { await deleteCamera(camera.id); toast.success(`Đã xóa camera ${camera.name}.`); onDeleted() } catch (error) { toast.error(error) } finally { setDeleting(false); setConfirm(false) }
  }
  return (
    <div className="flex flex-col gap-8">
      <section>
        <h3 className="mb-1 text-base font-semibold text-slate-900">Model nhận diện</h3>
        <p className="mb-3 text-sm text-slate-500">Pipeline (detector + model OCR) camera dùng mỗi khi bật phiên, kể cả khi tự bật lại lúc chạy 24/7. Áp dụng từ phiên kế tiếp.</p>
        <PipelineChoice camera={camera} pipelines={pipelines} session={session} active={active} onSaved={onSaved} />
      </section>
      <section>
        <h3 className="mb-1 text-base font-semibold text-slate-900">Vùng nhận diện và vùng loại trừ</h3>
        <ZoneEditor camera={camera} key={camera.id} onSaved={onSaved} />
      </section>
      <section>
        <h3 className="mb-1 text-base font-semibold text-slate-900">Vị trí</h3>
        <p className="mb-3 text-sm text-slate-500">Dùng để vẽ đường đi của xe qua các camera ở trang Hành trình. Áp dụng ngay.</p>
        <LocationEditor cameras={cameras.filter((c) => c.id !== camera.id)} onChange={setValue} value={value} />
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          {camera.location && <Button variant="ghost" disabled={saving} onClick={() => saveLocation(null)}>Xóa vị trí</Button>}
          <Button variant="primary" icon="save" loading={saving} disabled={!body} onClick={() => saveLocation(body)}>Lưu vị trí</Button>
        </div>
      </section>
      <section className="border-t border-slate-200 pt-5">
        <h3 className="mb-1 text-base font-semibold text-slate-900">Xóa camera</h3>
        <p className="mb-3 text-sm text-slate-500">Kết quả nhận diện đã lưu vẫn giữ trong trang Kết quả.</p>
        <Button variant="danger" icon="delete" disabled={active} title={active ? 'Dừng phiên trước khi xóa camera' : undefined} onClick={() => setConfirm(true)}>Xóa camera</Button>
        {active && <p className="mt-2 text-sm text-slate-500">Dừng phiên trước khi xóa camera.</p>}
      </section>
      <ConfirmDialog open={confirm} title={`Xóa camera ${camera.name}?`} message="Camera sẽ biến mất khỏi danh sách cùng bản ghi video của nó. Không thể hoàn tác." confirmLabel="Xóa camera" danger loading={deleting} onConfirm={remove} onCancel={() => setConfirm(false)} />
    </div>
  )
}

/** Plates to watch on every camera: a match (or one character off) raises an alert. */
export function WatchlistDrawer({ open, onClose, onCount }) {
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [plate, setPlate] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const refresh = useCallback(() => listWatchlist().then((list) => { setItems(list); onCount?.(list.length) }).catch((e) => setError(e.message)), [onCount])
  useEffect(() => { refresh() }, [refresh])
  const add = async (event) => {
    event.preventDefault()
    const clean = plate.replace(/[^A-Za-z0-9]/g, '')
    if (!clean) { setError('Nhập biển số cần theo dõi.'); return }
    setAdding(true)
    setError('')
    try { await addWatch(clean, note.trim()); setPlate(''); setNote(''); toast.success(`Đã theo dõi ${clean}.`); refresh() } catch (addError) { setError(addError.message) } finally { setAdding(false) }
  }
  const remove = async (item) => {
    try { await removeWatch(item.id); toast.success(`Đã bỏ theo dõi ${item.plate}.`); refresh() } catch (removeError) { toast.error(removeError) }
  }
  return (
    <Drawer open={open} onClose={onClose} title="Danh sách theo dõi" description="Biển trong danh sách xuất hiện trên bất kỳ camera nào (khớp hoặc lệch 1 ký tự) sẽ báo ngay trên trang này.">
      <form onSubmit={add} className="mb-5 flex flex-col gap-3 rounded-lg border border-slate-200 p-3">
        <Field label="Biển số" error={error}>
          {(props) => <PlateInput {...props} icon={null} maxLength={16} value={plate} onChange={setPlate} placeholder="VD: ABC1D23" />}
        </Field>
        <Field label="Ghi chú" hint="Không bắt buộc, VD: xe cần tìm theo yêu cầu số 12.">
          {(props) => <Input {...props} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />}
        </Field>
        <Button type="submit" variant="primary" icon="bell" loading={adding} className="self-end">Theo dõi</Button>
      </form>
      {items === null ? <SkeletonList rows={3} /> : !items.length ? (
        <EmptyState compact icon="bell" title="Chưa theo dõi biển nào" />
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 px-3 py-2.5">
              <PlateBadge plate={item.plate} size="sm" />
              <span className="min-w-0 flex-1 truncate text-sm text-slate-500" title={item.note}>{item.note || '—'}</span>
              <Button size="sm" variant="ghost" onClick={() => remove(item)}>Bỏ theo dõi</Button>
            </li>
          ))}
        </ul>
      )}
      {error && items && !plate && <Notice tone="danger" className="mt-3">{error}</Notice>}
    </Drawer>
  )
}

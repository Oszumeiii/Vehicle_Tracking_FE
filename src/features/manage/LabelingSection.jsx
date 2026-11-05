import { useCallback, useEffect, useRef, useState } from 'react'
import { createSet, deleteSet, getItem, listSets, nextItem, saveLabel, setReport as fetchReport } from '../../api/evaluation.js'
import { evidenceUrl, listCameras } from '../../api/live.js'
import { useAuth } from '../auth/hooks/useAuth'
import { formatNumber, formatPercent } from '../../lib/format'
import {
  Button, ConfirmDialog, EmptyState, ErrorState, Field, Input, Menu, Modal, Notice, PageHeader, PlateInput, Select, SkeletonList, Stat, Table, Tabs, Td, Th, Tr, cx, useToast,
} from '../../ui'

const percent = (value) => (value === null || value === undefined ? '—' : formatPercent(value, 1))

/** Authenticated evidence images of an item as object URLs, revoked when the item changes. */
function useEvidence(item) {
  const [images, setImages] = useState({ crops: [], frame: null })
  useEffect(() => {
    if (!item) return undefined
    let alive = true
    const urls = []
    const load = (path) => (path ? evidenceUrl(path).then((url) => (url && urls.push(url), url)) : Promise.resolve(null))
    Promise.all([Promise.all(item.crop_urls.map(load)), load(item.frame_url)])
      .then(([crops, frame]) => alive && setImages({ crops, frame }))
      .catch(() => {})
    return () => {
      alive = false
      urls.forEach((url) => URL.revokeObjectURL(url))
      setImages({ crops: [], frame: null })
    }
  }, [item])
  return images
}

const Kbd = ({ children }) => <kbd className="ml-1 rounded border border-current/30 px-1 font-sans text-xs opacity-70">{children}</kbd>

function Labeler({ set, onProgress }) {
  const [item, setItem] = useState(null)
  const [remaining, setRemaining] = useState(null)
  const [skipped, setSkipped] = useState([])
  const [history, setHistory] = useState([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showFrame, setShowFrame] = useState(false)
  const input = useRef(null)
  const images = useEvidence(item)

  const show = useCallback((next) => {
    setItem(next)
    setText(next?.my_label?.plate_text ?? '')
    setTimeout(() => input.current?.focus(), 0)
  }, [])
  const advance = useCallback(async (skip = skipped) => {
    const page = await nextItem(set.id, skip)
    setRemaining(page.remaining)
    show(page.item)
  }, [set.id, show, skipped])
  // Keyed by set id, so skipped items and history start empty for each set.
  useEffect(() => {
    nextItem(set.id)
      .then((page) => { setRemaining(page.remaining); show(page.item) })
      .catch((loadError) => setError(loadError.message))
  }, [set.id, show])

  const act = async (action) => {
    setBusy(true)
    setError('')
    try { await action() } catch (actionError) { setError(actionError.message) } finally { setBusy(false) }
  }
  const save = (plate) => act(async () => {
    await saveLabel(set.id, item.id, plate)
    setHistory((list) => [...list.filter((id) => id !== item.id), item.id])
    onProgress()
    await advance()
  })
  const skip = () => act(async () => { const next = [...skipped, item.id]; setSkipped(next); await advance(next) })
  const back = () => act(async () => {
    const previous = history.at(-1)
    setHistory((list) => list.slice(0, -1))
    show(await getItem(set.id, previous))
  })
  const onKeyDown = (event) => {
    if (busy) return
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); save(null) }
    else if (event.key === 'Escape') { event.preventDefault(); skip() }
    else if (event.key === 'ArrowLeft' && event.altKey && history.length) { event.preventDefault(); back() }
  }

  if (!item) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white">
        {error ? <ErrorState error={{ message: error }} /> : remaining === null ? <SkeletonList className="p-4" rows={3} /> : (
          <EmptyState
            icon="check_circle"
            title={remaining === 0 ? 'Bạn đã gán nhãn hết bộ này. Cảm ơn!' : `Còn ${formatNumber(remaining)} mẫu bạn đã bỏ qua`}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {remaining > 0 && <Button variant="primary" onClick={() => act(async () => { setSkipped([]); await advance([]) })}>Xem lại các mẫu đã bỏ qua</Button>}
                {history.length > 0 && <Button onClick={back}>Sửa mẫu vừa gán</Button>}
              </div>
            }
          />
        )}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-sm text-slate-500">
        Đọc biển số từ 5 ảnh của cùng một xe. Gõ đúng ký tự nhìn thấy, không cần dấu gạch. Chọn <span className="font-medium text-slate-700">Không đọc được</span> nếu chính bạn cũng không đọc ra. Kết quả của máy được ẩn để nhãn độc lập.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {item.crop_urls.map((url, index) => (
          <div key={url} className="flex aspect-[3/1] items-center justify-center overflow-hidden rounded-md bg-slate-900">
            {images.crops[index] ? <img alt={`Ảnh biển số ${index + 1}`} src={images.crops[index]} className="h-full w-full object-contain [image-rendering:pixelated]" /> : null}
          </div>
        ))}
      </div>
      <form onSubmit={(event) => { event.preventDefault(); if (text.trim()) save(text) }} className="flex flex-wrap items-end gap-2">
        <Field label="Biển số đọc được" className="w-full sm:w-64">
          {(props) => <PlateInput {...props} icon={null} ref={input} disabled={busy} maxLength={20} value={text} onChange={setText} onKeyDown={onKeyDown} placeholder="VD: ABC1D23" />}
        </Field>
        <Button type="submit" variant="primary" disabled={busy || !text.trim()}>Lưu<Kbd>↵</Kbd></Button>
        <Button disabled={busy} onClick={() => save(null)}>Không đọc được<Kbd>Ctrl ↵</Kbd></Button>
        <Button variant="ghost" disabled={busy} onClick={skip}>Bỏ qua<Kbd>Esc</Kbd></Button>
        <Button variant="ghost" disabled={busy || !history.length} onClick={back}>Quay lại<Kbd>Alt ←</Kbd></Button>
      </form>
      {item.my_label && <Notice tone="info">Bạn đã gán trước đó: <span className="font-mono">{item.my_label.plate_text ?? 'Không đọc được'}</span>. Lưu lại để sửa.</Notice>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm text-slate-500">
        <span>Còn {formatNumber(remaining)} mẫu chưa gán.</span>
        {images.frame && <Button size="sm" variant="ghost" icon="image" onClick={() => setShowFrame((value) => !value)}>{showFrame ? 'Ẩn khung hình' : 'Xem khung hình chứa xe'}</Button>}
      </div>
      {showFrame && images.frame && <img alt="Khung hình chứa xe" src={images.frame} className="w-full rounded-md bg-slate-900" />}
    </div>
  )
}

const CHART = { width: 640, height: 220, left: 40, right: 16, top: 14, bottom: 30 }
const SERIES = [
  { key: 'precision', label: 'Độ chính xác', color: '#2563eb', dash: '' },
  { key: 'coverage', label: 'Tỷ lệ đọc rõ', color: '#64748b', dash: '5 4' },
]

function ThresholdChart({ rows, recommended }) {
  const [hover, setHover] = useState(null)
  const { width, height, left, right, top, bottom } = CHART
  const x = (t) => left + ((t - 0.5) / 0.49) * (width - left - right)
  const y = (v) => top + (1 - v) * (height - top - bottom)
  const path = (key) => rows.filter((row) => row[key] !== null).map((row, i) => `${i ? 'L' : 'M'}${x(row.threshold).toFixed(1)},${y(row[key]).toFixed(1)}`).join('')
  const step = (width - left - right) / (rows.length - 1)
  return (
    <figure className="rounded-lg border border-slate-200 bg-white p-4">
      <figcaption className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
        <span className="font-medium text-slate-900">Độ chính xác và tỷ lệ đọc rõ theo ngưỡng tin cậy</span>
        <span className="flex gap-4">
          {SERIES.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <svg width="18" height="4" aria-hidden="true"><line x1="0" x2="18" y1="2" y2="2" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} /></svg>
              {s.label}
            </span>
          ))}
        </span>
      </figcaption>
      <div className="relative">
        <svg aria-label="Độ chính xác và tỷ lệ đọc rõ theo ngưỡng tin cậy" role="img" viewBox={`0 0 ${width} ${height}`} className="w-full">
          {[0, 0.25, 0.5, 0.75, 1].map((v) => (
            <g key={v}>
              <line x1={left} x2={width - right} y1={y(v)} y2={y(v)} stroke="#e2e8f0" />
              <text textAnchor="end" x={left - 6} y={y(v) + 4} fontSize="12" fill="#64748b">{v * 100}%</text>
            </g>
          ))}
          {[0.5, 0.6, 0.7, 0.8, 0.9, 0.99].map((t) => <text key={t} textAnchor="middle" x={x(t)} y={height - 10} fontSize="12" fill="#64748b">{t.toFixed(2).replace('.', ',')}</text>)}
          {recommended !== null && <line x1={x(recommended)} x2={x(recommended)} y1={top} y2={height - bottom} stroke="#059669" strokeWidth="1.5" strokeDasharray="3 3" />}
          {SERIES.map((s) => <path d={path(s.key)} fill="none" key={s.key} stroke={s.color} strokeDasharray={s.dash} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />)}
          {hover && (
            <g>
              <line x1={x(hover.threshold)} x2={x(hover.threshold)} y1={top} y2={height - bottom} stroke="#94a3b8" />
              {SERIES.map((s) => hover[s.key] !== null && <circle cx={x(hover.threshold)} cy={y(hover[s.key])} fill={s.color} key={s.key} r="4" stroke="#fff" strokeWidth="2" />)}
            </g>
          )}
          {rows.map((row) => <rect fill="transparent" height={height - top - bottom} key={row.threshold} onMouseEnter={() => setHover(row)} onMouseLeave={() => setHover(null)} width={step} x={x(row.threshold) - step / 2} y={top} />)}
        </svg>
        {hover && (
          <div className="pointer-events-none absolute top-2 -translate-x-1/2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-md" style={{ left: `${(x(hover.threshold) / width) * 100}%` }}>
            <p className="font-medium">Ngưỡng {formatNumber(hover.threshold, 2)}</p>
            <p>Độ chính xác {percent(hover.precision)}</p>
            <p>Tỷ lệ đọc rõ {percent(hover.coverage)}</p>
            <p className="text-slate-500">{hover.correct}/{hover.readable} đúng</p>
          </div>
        )}
      </div>
    </figure>
  )
}

function Report({ set }) {
  const [target, setTarget] = useState(0.95)
  const [minLabels, setMinLabels] = useState(1)
  const [report, setReport] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    let alive = true
    fetchReport(set.id, { target, minLabels })
      .then((data) => alive && setReport(data))
      .catch((loadError) => alive && setError(loadError))
    return () => { alive = false }
  }, [set.id, target, minLabels])
  if (error) return <ErrorState error={error} />
  if (!report) return <SkeletonList rows={4} />
  const shown = report.thresholds.filter((row) => Math.round(row.threshold * 100) % 5 === 0 || row.threshold === report.recommended_threshold)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-3">
        <Field label="Độ chính xác mục tiêu">
          {(props) => <Select {...props} className="w-32" value={target} onChange={(event) => setTarget(Number(event.target.value))}>{[0.9, 0.95, 0.98, 0.99].map((v) => <option key={v} value={v}>{percent(v)}</option>)}</Select>}
        </Field>
        <Field label="Số nhãn tối thiểu mỗi mẫu">
          {(props) => <Select {...props} className="w-32" value={minLabels} onChange={(event) => setMinLabels(Number(event.target.value))}>{[1, 2, 3].map((v) => <option key={v} value={v}>{v}</option>)}</Select>}
        </Field>
      </div>
      <dl className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-white p-4 lg:grid-cols-4">
        <Stat label="Ngưỡng đề xuất" value={report.recommended_threshold != null ? formatNumber(report.recommended_threshold, 2) : 'Chưa đạt'} />
        <Stat label="Mẫu dùng để tính" value={formatNumber(report.samples)} hint={`${report.disagreements} mẫu bị loại vì người gán không đồng ý`} />
        <Stat label="Đồng thuận giữa người gán" value={percent(report.agreement)} hint={`${report.multi_labelled} mẫu có từ 2 nhãn`} />
        <Stat label="Khớp chính xác (mọi ngưỡng)" value={percent(report.exact_match)} hint={`${report.unreadable_by_labeller} mẫu người không đọc được`} />
      </dl>
      {report.samples > 0 ? <ThresholdChart recommended={report.recommended_threshold} rows={report.thresholds} /> : <Notice>Chưa có mẫu nào được gán nhãn đủ để tính.</Notice>}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white">
          <Table label="Theo ngưỡng">
            <thead><tr><Th>Ngưỡng</Th><Th align="right">Đọc rõ</Th><Th align="right">Đúng</Th><Th align="right">Độ chính xác</Th><Th align="right">Tỷ lệ đọc rõ</Th></tr></thead>
            <tbody>
              {shown.map((row) => (
                <Tr key={row.threshold} className={row.threshold === report.recommended_threshold ? 'bg-emerald-50 font-medium' : undefined}>
                  <Td className="font-mono">{formatNumber(row.threshold, 2)}</Td><Td align="right">{row.readable}</Td><Td align="right">{row.correct}</Td><Td align="right">{percent(row.precision)}</Td><Td align="right">{percent(row.coverage)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white">
          <Table label="Theo khoảng độ tin cậy">
            <thead><tr><Th>Khoảng độ tin cậy</Th><Th align="right">Mẫu</Th><Th align="right">Khớp chính xác</Th></tr></thead>
            <tbody>{report.bins.map((bin) => <Tr key={bin.bin}><Td className="font-mono">{formatNumber(bin.from, 2)}–{formatNumber(bin.to, 2)}</Td><Td align="right">{bin.samples}</Td><Td align="right">{percent(bin.exact_match)}</Td></Tr>)}</tbody>
          </Table>
        </div>
      </div>
      <p className="text-sm text-slate-500">Độ chính xác: tỷ lệ biển máy đánh dấu "đọc rõ" khớp đúng nhãn. Tỷ lệ đọc rõ: phần mẫu được máy đánh dấu "đọc rõ". Chỉ mẫu mà mọi người gán nhãn đều đồng ý mới được dùng; kết quả duyệt trong ứng dụng không được tính là nhãn.</p>
    </div>
  )
}

function CreateSetModal({ open, onClose, onCreated }) {
  const [cameras, setCameras] = useState([])
  const [name, setName] = useState('')
  const [camera, setCamera] = useState('')
  const [perBin, setPerBin] = useState(30)
  const [minWidth, setMinWidth] = useState(51)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!open) return
    listCameras().then((list) => { setCameras(list); setCamera((current) => current || list[0]?.id || '') }).catch(() => {})
  }, [open])
  const submit = async (event) => {
    event.preventDefault()
    if (!name.trim()) { setError('Đặt tên cho bộ mẫu.'); return }
    setSaving(true)
    setError('')
    try { onCreated(await createSet(name.trim(), camera, perBin, minWidth)); setName('') } catch (createError) { setError(createError.message) } finally { setSaving(false) }
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tạo bộ mẫu gán nhãn"
      description="Lấy ngẫu nhiên các lượt xe từ một camera, đều theo 7 khoảng độ tin cậy."
      footer={<><Button onClick={onClose}>Huỷ</Button><Button type="submit" form="set-form" variant="primary" loading={saving} disabled={!camera}>Tạo bộ mẫu</Button></>}
    >
      <form id="set-form" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Tên bộ mẫu" required error={error && !name.trim() ? error : undefined}>
          {(props) => <Input {...props} value={name} onChange={(event) => setName(event.target.value)} placeholder="VD: Camboriú tuần 45" />}
        </Field>
        <Field label="Camera" hint={!cameras.length ? 'Chưa có camera nào.' : undefined}>
          {(props) => <Select {...props} value={camera} onChange={(event) => setCamera(event.target.value)}>{cameras.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Số mẫu mỗi khoảng" hint="7 khoảng độ tin cậy.">
            {(props) => <Input {...props} type="number" min={1} max={200} value={perBin} onChange={(event) => setPerBin(Number(event.target.value))} />}
          </Field>
          <Field label="Chiều rộng ảnh tối thiểu (px)" hint="Dưới ~51 px người cũng khó đọc. 0 = lấy tất cả.">
            {(props) => <Input {...props} type="number" min={0} max={2000} value={minWidth} onChange={(event) => setMinWidth(Number(event.target.value))} />}
          </Field>
        </div>
        {error && name.trim() && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </form>
    </Modal>
  )
}

/** Blind labelling of live tracks (everyone) and the threshold report (administrators). */
export function LabelingSection() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const toast = useToast()
  const [sets, setSets] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [tab, setTab] = useState('label')
  const [creating, setCreating] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const apply = useCallback((list) => {
    setSets(list)
    setSelectedId((current) => (list.some((s) => s.id === current) ? current : list[0]?.id ?? null))
  }, [])
  const refresh = useCallback(async () => apply(await listSets()), [apply])
  useEffect(() => { listSets().then(apply).catch(() => setSets([])) }, [apply])
  const set = sets?.find((s) => s.id === selectedId)
  const remove = async () => {
    setDeleting(true)
    try { await deleteSet(set.id); toast.success(`Đã xóa bộ mẫu ${set.name}.`); await refresh() } catch (error) { toast.error(error) } finally { setDeleting(false); setConfirmDelete(false) }
  }

  return (
    <>
      <PageHeader
        title="Gán nhãn"
        description="Đọc ảnh biển số và gán nhãn độc lập với máy, để đo độ chính xác và chọn ngưỡng tin cậy."
        actions={isAdmin && <Button variant="primary" icon="add" onClick={() => setCreating(true)}>Tạo bộ mẫu</Button>}
      />
      {sets === null ? <SkeletonList rows={3} /> : !sets.length ? (
        <div className="rounded-lg border border-slate-200 bg-white">
          <EmptyState icon="label" title="Chưa có bộ mẫu nào" description={isAdmin ? 'Tạo một bộ mẫu từ camera đã có lượt xe.' : 'Nhờ quản trị viên tạo bộ mẫu.'} action={isAdmin && <Button variant="primary" onClick={() => setCreating(true)}>Tạo bộ mẫu</Button>} />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Bộ mẫu" className="w-full sm:w-80">
              {(props) => (
                <Select {...props} value={selectedId || ''} onChange={(event) => { setSelectedId(event.target.value); setTab('label') }}>
                  {sets.map((s) => <option key={s.id} value={s.id}>{s.name} · bạn {s.my_labels}/{s.items}</option>)}
                </Select>
              )}
            </Field>
            {set && (
              <div className="min-w-[14rem] flex-1">
                <p className="mb-1.5 text-sm text-slate-500">{formatNumber(set.items)} mẫu · {formatNumber(set.labelled_items)} đã có nhãn · {set.labelers} người gán · của bạn {formatNumber(set.my_labels)}</p>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Tiến độ của bạn" aria-valuemin={0} aria-valuemax={set.items} aria-valuenow={set.my_labels}>
                  <div className={cx('h-full rounded-full', set.my_labels >= set.items ? 'bg-emerald-600' : 'bg-blue-600')} style={{ width: `${(set.my_labels / Math.max(set.items, 1)) * 100}%` }} />
                </div>
              </div>
            )}
            {isAdmin && set && <Menu label="Thao tác với bộ mẫu" items={[{ label: 'Xóa bộ mẫu', icon: 'delete', danger: true, onClick: () => setConfirmDelete(true) }]} />}
          </div>
          {isAdmin && <Tabs label="Gán nhãn hoặc báo cáo" tabs={[{ value: 'label', label: 'Gán nhãn' }, { value: 'report', label: 'Báo cáo ngưỡng' }]} value={tab} onChange={(value) => { setTab(value); refresh().catch(() => {}) }} />}
          {set && (tab === 'report' && isAdmin ? <Report key={set.id} set={set} /> : <Labeler key={set.id} onProgress={() => refresh().catch(() => {})} set={set} />)}
        </div>
      )}
      <CreateSetModal open={creating} onClose={() => setCreating(false)} onCreated={async (created) => { setCreating(false); toast.success(`Đã tạo bộ mẫu ${created.name || ''}.`); await refresh(); setSelectedId(created.id) }} />
      <ConfirmDialog open={confirmDelete} title={`Xóa bộ mẫu ${set?.name || ''}?`} message="Bộ mẫu và mọi nhãn đã gán sẽ bị xóa. Lượt xe gốc vẫn giữ." confirmLabel="Xóa bộ mẫu" danger loading={deleting} onConfirm={remove} onCancel={() => setConfirmDelete(false)} />
    </>
  )
}

export default LabelingSection

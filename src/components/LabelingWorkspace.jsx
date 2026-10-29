import { useCallback, useEffect, useRef, useState } from 'react'
import { createSet, deleteSet, getItem, listSets, nextItem, saveLabel, setReport as fetchReport } from '../api/evaluation.js'
import { evidenceUrl, listCameras } from '../api/live.js'
import Icon from './Icon.jsx'

const percent = (value) => (value === null || value === undefined ? '—' : `${Math.round(value * 1000) / 10}%`)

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

function Labeler({ set, onProgress }) {
  const [item, setItem] = useState(null)
  const [remaining, setRemaining] = useState(null)
  const [skipped, setSkipped] = useState([])
  const [history, setHistory] = useState([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef(null)
  const images = useEvidence(item)

  const show = useCallback((next) => {
    setItem(next)
    setText(next?.my_label?.plate_text ?? '')
    setTimeout(() => input.current?.focus(), 0)
  }, [])
  const advance = useCallback(
    async (skip = skipped) => {
      const page = await nextItem(set.id, skip)
      setRemaining(page.remaining)
      show(page.item)
    },
    [set.id, show, skipped],
  )
  // Keyed by set id, so skipped items and history start empty for each set.
  useEffect(() => {
    nextItem(set.id)
      .then((page) => {
        setRemaining(page.remaining)
        show(page.item)
      })
      .catch((loadError) => setError(loadError.message))
  }, [set.id, show])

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
  const save = (plate) =>
    act(async () => {
      await saveLabel(set.id, item.id, plate)
      setHistory((list) => [...list.filter((id) => id !== item.id), item.id])
      onProgress()
      await advance()
    })
  const skip = () =>
    act(async () => {
      const next = [...skipped, item.id]
      setSkipped(next)
      await advance(next)
    })
  const back = () =>
    act(async () => {
      const previous = history.at(-1)
      setHistory((list) => list.slice(0, -1))
      show(await getItem(set.id, previous))
    })

  if (!item)
    return (
      <div className="label-done">
        {error ? <span className="live-error">{error}</span> : remaining === null ? 'Đang tải…' : remaining === 0 ? 'Bạn đã gán nhãn hết bộ này. Cảm ơn!' : `Còn ${remaining} mẫu đã bỏ qua.`}
        {remaining > 0 && (
          <button className="live-button" onClick={() => act(async () => { setSkipped([]); await advance([]) })} type="button">Xem lại các mẫu đã bỏ qua</button>
        )}
        {history.length > 0 && <button className="live-link" onClick={back} type="button">Sửa mẫu vừa gán</button>}
      </div>
    )
  return (
    <div className="labeler">
      <p className="live-muted">
        Đọc biển số từ 5 ảnh crop (cùng một xe, các thời điểm khác nhau). Gõ đúng ký tự nhìn thấy, không cần dấu gạch; chọn <strong>Không đọc được</strong> nếu chính bạn cũng không đọc ra. Kết quả máy đọc được ẩn để nhãn độc lập.
      </p>
      <div className="label-crops">
        {item.crop_urls.map((url, index) => (images.crops[index] ? <img alt={`Crop ${index + 1}`} key={url} src={images.crops[index]} /> : <div className="label-crop-empty" key={url} />))}
      </div>
      <form
        className="label-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (text.trim()) save(text)
        }}
      >
        <input aria-label="Biển số đọc được" autoComplete="off" disabled={busy} maxLength={20} onChange={(event) => setText(event.target.value.toUpperCase())} placeholder="VD: ABC1D23" ref={input} value={text} />
        <button className="live-button primary" disabled={busy || !text.trim()} type="submit">Lưu (Enter)</button>
        <button className="live-button" disabled={busy} onClick={() => save(null)} type="button">Không đọc được</button>
        <button className="live-button" disabled={busy} onClick={skip} type="button">Bỏ qua</button>
        <button className="live-link" disabled={busy || !history.length} onClick={back} type="button">Quay lại</button>
      </form>
      {item.my_label && <span className="live-muted">Đã gán trước đó: {item.my_label.plate_text ?? 'Không đọc được'}. Lưu lại để sửa.</span>}
      {error && <span className="live-error">{error}</span>}
      {images.frame && <img alt="Khung hình chứa xe" className="label-frame" src={images.frame} />}
      <span className="live-muted">Còn {remaining} mẫu chưa gán.</span>
    </div>
  )
}

const CHART = { width: 640, height: 220, left: 40, right: 16, top: 14, bottom: 30 }
const SERIES = [
  { key: 'precision', label: 'Precision', color: '#2f8a5c' },
  { key: 'coverage', label: 'Coverage', color: '#c2741a' },
]

function ThresholdChart({ rows, recommended }) {
  const [hover, setHover] = useState(null)
  const { width, height, left, right, top, bottom } = CHART
  const x = (t) => left + ((t - 0.5) / 0.49) * (width - left - right)
  const y = (v) => top + (1 - v) * (height - top - bottom)
  const path = (key) =>
    rows
      .filter((row) => row[key] !== null)
      .map((row, i) => `${i ? 'L' : 'M'}${x(row.threshold).toFixed(1)},${y(row[key]).toFixed(1)}`)
      .join('')
  const last = rows.at(-1)
  const step = (width - left - right) / (rows.length - 1)
  return (
    <figure className="label-chart">
      <figcaption>
        Precision và coverage của trạng thái “đọc rõ” theo ngưỡng
        <span className="label-legend">{SERIES.map((s) => <span key={s.key}><i style={{ background: s.color }} />{s.label}</span>)}</span>
      </figcaption>
      <svg aria-label="Precision và coverage theo ngưỡng tin cậy" role="img" viewBox={`0 0 ${width} ${height}`}>
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line className="grid" x1={left} x2={width - right} y1={y(v)} y2={y(v)} />
            <text className="tick" textAnchor="end" x={left - 6} y={y(v) + 3}>{v * 100}%</text>
          </g>
        ))}
        {[0.5, 0.6, 0.7, 0.8, 0.9, 0.99].map((t) => (
          <text className="tick" key={t} textAnchor="middle" x={x(t)} y={height - 10}>{t.toFixed(2)}</text>
        ))}
        {recommended !== null && <line className="recommended" x1={x(recommended)} x2={x(recommended)} y1={top} y2={height - bottom} />}
        {SERIES.map((s) => <path d={path(s.key)} fill="none" key={s.key} stroke={s.color} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />)}
        {SERIES.map((s) => last[s.key] !== null && <text className="series-label" key={s.key} x={x(last.threshold) - 4} y={y(last[s.key]) - 6} textAnchor="end">{s.label}</text>)}
        {hover && (
          <g>
            <line className="crosshair" x1={x(hover.threshold)} x2={x(hover.threshold)} y1={top} y2={height - bottom} />
            {SERIES.map((s) => hover[s.key] !== null && <circle cx={x(hover.threshold)} cy={y(hover[s.key])} fill={s.color} key={s.key} r="4" stroke="#fff" strokeWidth="2" />)}
          </g>
        )}
        {rows.map((row) => (
          <rect fill="transparent" height={height - top - bottom} key={row.threshold} onMouseEnter={() => setHover(row)} onMouseLeave={() => setHover(null)} width={step} x={x(row.threshold) - step / 2} y={top} />
        ))}
      </svg>
      {hover && (
        <div className="label-tooltip" style={{ left: `${(x(hover.threshold) / width) * 100}%` }}>
          <strong>Ngưỡng {hover.threshold.toFixed(2)}</strong>
          <span>Precision {percent(hover.precision)}</span>
          <span>Coverage {percent(hover.coverage)}</span>
          <span>{hover.correct}/{hover.readable} đúng</span>
        </div>
      )}
    </figure>
  )
}

function Report({ set }) {
  const [target, setTarget] = useState(0.95)
  const [minLabels, setMinLabels] = useState(1)
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    fetchReport(set.id, { target, minLabels })
      .then((data) => alive && setReport(data))
      .catch((loadError) => alive && setError(loadError.message))
    return () => {
      alive = false
    }
  }, [set.id, target, minLabels])
  if (error) return <span className="live-error">{error}</span>
  if (!report) return <span className="live-muted">Đang tính…</span>
  const shown = report.thresholds.filter((row) => Math.round(row.threshold * 100) % 5 === 0 || row.threshold === report.recommended_threshold)
  return (
    <div className="label-report">
      <div className="label-report-controls">
        <label>Precision mục tiêu <select onChange={(event) => setTarget(Number(event.target.value))} value={target}>{[0.9, 0.95, 0.98, 0.99].map((v) => <option key={v} value={v}>{percent(v)}</option>)}</select></label>
        <label>Số nhãn tối thiểu mỗi mẫu <select onChange={(event) => setMinLabels(Number(event.target.value))} value={minLabels}>{[1, 2, 3].map((v) => <option key={v} value={v}>{v}</option>)}</select></label>
      </div>
      <div className="label-tiles">
        <div><small>Ngưỡng đề xuất</small><strong>{report.recommended_threshold ?? 'Chưa đạt'}</strong></div>
        <div><small>Mẫu dùng tính</small><strong>{report.samples}</strong><span>{report.disagreements} bất đồng bị loại</span></div>
        <div><small>Đồng thuận người gán</small><strong>{percent(report.agreement)}</strong><span>{report.multi_labelled} mẫu có ≥2 nhãn</span></div>
        <div><small>Khớp chính xác (mọi ngưỡng)</small><strong>{percent(report.exact_match)}</strong><span>{report.unreadable_by_labeller} mẫu người không đọc được</span></div>
      </div>
      {report.samples > 0 ? <ThresholdChart recommended={report.recommended_threshold} rows={report.thresholds} /> : <p className="live-muted">Chưa có mẫu nào được gán nhãn đủ để tính.</p>}
      <table className="label-table">
        <thead><tr><th>Ngưỡng</th><th>Đọc rõ</th><th>Đúng</th><th>Precision</th><th>Coverage</th></tr></thead>
        <tbody>
          {shown.map((row) => (
            <tr className={row.threshold === report.recommended_threshold ? 'recommended' : ''} key={row.threshold}>
              <td>{row.threshold.toFixed(2)}</td><td>{row.readable}</td><td>{row.correct}</td><td>{percent(row.precision)}</td><td>{percent(row.coverage)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Độ chính xác theo khoảng tin cậy</h3>
      <table className="label-table">
        <thead><tr><th>Confidence</th><th>Mẫu</th><th>Khớp chính xác</th></tr></thead>
        <tbody>{report.bins.map((bin) => <tr key={bin.bin}><td>{bin.from.toFixed(2)}–{bin.to.toFixed(2)}</td><td>{bin.samples}</td><td>{percent(bin.exact_match)}</td></tr>)}</tbody>
      </table>
      <p className="live-muted">Precision: tỷ lệ biển máy đánh dấu “đọc rõ” khớp đúng nhãn. Coverage: tỷ lệ mẫu được đánh dấu “đọc rõ”. Chỉ mẫu mà mọi người gán nhãn đồng ý mới được dùng; review trong app không bao giờ là nhãn.</p>
    </div>
  )
}

function CreateSet({ onCreated }) {
  const [cameras, setCameras] = useState([])
  const [name, setName] = useState('')
  const [camera, setCamera] = useState('')
  const [perBin, setPerBin] = useState(30)
  const [minWidth, setMinWidth] = useState(51)
  const [error, setError] = useState('')
  useEffect(() => {
    listCameras().then((list) => { setCameras(list); setCamera((current) => current || list[0]?.id || '') }).catch(() => {})
  }, [])
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      onCreated(await createSet(name.trim(), camera, perBin, minWidth))
      setName('')
    } catch (createError) {
      setError(createError.message)
    }
  }
  return (
    <form className="live-camera-form" onSubmit={submit}>
      <input aria-label="Tên bộ mẫu" onChange={(event) => setName(event.target.value)} placeholder="Tên bộ mẫu" required value={name} />
      <select aria-label="Camera" onChange={(event) => setCamera(event.target.value)} required value={camera}>
        {cameras.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <input aria-label="Số mẫu mỗi khoảng tin cậy" max={200} min={1} onChange={(event) => setPerBin(Number(event.target.value))} title="Số mẫu mỗi khoảng tin cậy (7 khoảng)" type="number" value={perBin} />
      <input aria-label="Chiều rộng crop tối thiểu (px)" max={2000} min={0} onChange={(event) => setMinWidth(Number(event.target.value))} title="Chỉ lấy biển có crop rộng từ chừng này pixel (0: lấy tất cả). Biển nhỏ hơn khoảng 51 px thì người cũng không đọc được." type="number" value={minWidth} />
      <button className="live-button primary" disabled={!camera} type="submit"><Icon name="file" size={14} />Tạo bộ mẫu</button>
      {error && <span className="live-error">{error}</span>}
    </form>
  )
}

export default function LabelingWorkspace({ isAdmin }) {
  const [sets, setSets] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [tab, setTab] = useState('label')
  const apply = useCallback((list) => {
    setSets(list)
    setSelectedId((current) => (list.some((s) => s.id === current) ? current : list[0]?.id ?? null))
  }, [])
  const refresh = useCallback(async () => apply(await listSets()), [apply])
  useEffect(() => {
    listSets().then(apply).catch(() => {})
  }, [apply])
  const set = sets.find((s) => s.id === selectedId)

  return (
    <div className="live-workspace">
      <aside className="live-cameras">
        <h2>Bộ mẫu gán nhãn</h2>
        {sets.map((s) => (
          <button className={s.id === selectedId ? 'active' : ''} key={s.id} onClick={() => { setSelectedId(s.id); setTab('label') }} type="button">
            <span>{s.name}</span>
            <small>Bạn: {s.my_labels}/{s.items} · {s.labelers} người gán</small>
          </button>
        ))}
        {!sets.length && <p className="live-muted">{isAdmin ? 'Chưa có bộ mẫu. Tạo từ một camera đã có track.' : 'Chưa có bộ mẫu nào. Nhờ admin tạo.'}</p>}
        {isAdmin && <CreateSet onCreated={async (created) => { await refresh(); setSelectedId(created.id) }} />}
      </aside>
      {set ? (
        <section className="live-main">
          <div className="live-heading">
            <div>
              <h2>{set.name}</h2>
              <span className="live-muted">{set.items} mẫu · {set.labelled_items} đã có nhãn · {set.labelers} người gán · của bạn {set.my_labels}</span>
              <div className="label-progress" role="progressbar" aria-valuemin={0} aria-valuemax={set.items} aria-valuenow={set.my_labels}><i style={{ width: `${(set.my_labels / Math.max(set.items, 1)) * 100}%` }} /></div>
            </div>
            {isAdmin && (
              <div className="live-actions">
                <button className="live-link" onClick={async () => { await deleteSet(set.id); await refresh() }} title="Xóa bộ mẫu và nhãn; track vẫn giữ" type="button">Xóa bộ mẫu</button>
              </div>
            )}
          </div>
          {isAdmin && (
            <div className="source-tabs live-tabs label-tabs" role="tablist">
              {[['label', 'Gán nhãn'], ['report', 'Báo cáo ngưỡng']].map(([key, label]) => (
                <button aria-selected={tab === key} className={tab === key ? 'active' : ''} key={key} onClick={() => { setTab(key); refresh().catch(() => {}) }} role="tab" type="button">{label}</button>
              ))}
            </div>
          )}
          {tab === 'report' && isAdmin ? <Report key={set.id} set={set} /> : <Labeler key={set.id} onProgress={() => refresh().catch(() => {})} set={set} />}
        </section>
      ) : (
        <section className="live-main"><p className="live-muted">Chọn một bộ mẫu.</p></section>
      )}
    </div>
  )
}

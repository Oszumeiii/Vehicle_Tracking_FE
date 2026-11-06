import { useEffect, useRef, useState } from 'react'
import { cameraSnapshot, updateCamera } from '../api/live.js'
import { Button, EmptyState, SegmentedControl, Spinner, useToast } from '../ui'
import { validRoi } from '../lib/roi.js'

const clamp = (value) => Math.min(1, Math.max(0, value))
const round = (value) => Math.round(value * 1000) / 1000
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Draw on the camera's latest real frame, from the next session on:
 * - the detection region (one box): the detector looks only there, scaled up, so small
 *   plates in the lanes near the camera are found;
 * - exclude zones: detections centred inside one (a street sign, a billboard) are ignored.
 * Coordinates are normalized, so they match the stream at any resolution.
 */
function ZoneEditor({ camera, onSaved }) {
  const toast = useToast()
  const [snapshot, setSnapshot] = useState(undefined)
  const [zones, setZones] = useState(camera.exclude_zones || [])
  const [roi, setRoi] = useState(camera.detect_roi || null)
  const [mode, setMode] = useState('roi')
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const area = useRef(null)

  useEffect(() => {
    let url = null
    cameraSnapshot(camera.id)
      .then((value) => { url = value; setSnapshot(value) })
      .catch(() => setSnapshot(null))
    return () => url && URL.revokeObjectURL(url)
  }, [camera.id])

  const point = (event) => {
    const rect = area.current.getBoundingClientRect()
    return [clamp((event.clientX - rect.left) / rect.width), clamp((event.clientY - rect.top) / rect.height)]
  }
  const start = (event) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const [x, y] = point(event)
    setDraft({ x0: x, y0: y, x1: x, y1: y })
  }
  const move = (event) => { if (draft) { const [x, y] = point(event); setDraft({ ...draft, x1: x, y1: y }) } }
  const finish = () => {
    if (!draft) return
    const zone = [Math.min(draft.x0, draft.x1), Math.min(draft.y0, draft.y1), Math.max(draft.x0, draft.x1), Math.max(draft.y0, draft.y1)].map(round)
    setDraft(null)
    if (mode === 'roi') {
      if (validRoi(zone)) setRoi(zone)
      else toast.error('Vùng nhận diện cần rộng và cao ít nhất 10% khung hình.')
    } else if (zone[2] - zone[0] > 0.01 && zone[3] - zone[1] > 0.01) setZones((list) => [...list, zone].slice(0, 16))
  }
  const save = async () => {
    setSaving(true)
    try {
      onSaved(await updateCamera(camera.id, { exclude_zones: zones, detect_roi: roi }))
      toast.success('Đã lưu vùng nhận diện và vùng loại trừ. Áp dụng từ phiên kế tiếp.')
    } catch (error) {
      toast.error(error)
    } finally {
      setSaving(false)
    }
  }
  const style = ([x1, y1, x2, y2]) => ({ left: `${x1 * 100}%`, top: `${y1 * 100}%`, width: `${(x2 - x1) * 100}%`, height: `${(y2 - y1) * 100}%` })
  const changed = !same(zones, camera.exclude_zones || []) || !same(roi, camera.detect_roi || null)

  if (snapshot === undefined) return <p className="flex items-center gap-2 text-sm text-slate-500"><Spinner size="sm" />Đang tải khung hình…</p>
  if (snapshot === null) return <EmptyState compact icon="image" title="Chưa có khung hình nào từ camera này" description="Bật phiên một lúc để có ảnh, rồi quay lại vẽ vùng loại trừ." />
  return (
    <div className="flex flex-col gap-3">
      <SegmentedControl
        label="Vẽ"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'roi', label: 'Vùng nhận diện', hint: 'Một vùng: chỉ tìm biển trong vùng này, được phóng to lên' },
          { value: 'exclude', label: 'Vùng loại trừ', hint: 'Nhiều vùng: bỏ qua biển nằm trong (biển tên đường, bảng quảng cáo)' },
        ]}
      />
      <p className="text-sm text-slate-500">
        {mode === 'roi'
          ? 'Kéo để khoanh các làn xe gần camera. Bộ phát hiện chỉ tìm biển trong vùng này và phóng to nó lên, nên biển nhỏ dễ bắt hơn. Không vẽ thì dùng cả khung hình.'
          : 'Kéo để khoanh biển tên đường, bảng quảng cáo cố định… Biển có tâm nằm trong vùng bị bỏ qua. Tối đa 16 vùng.'}
      </p>
      <div ref={area} role="presentation" onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} className="relative cursor-crosshair touch-none select-none overflow-hidden rounded-lg bg-slate-900">
        <img alt="Khung hình mới nhất của camera" draggable="false" src={snapshot} className="block w-full" />
        {zones.map((zone, index) => (
          <span key={zone.join()} style={style(zone)} className="absolute flex items-start justify-start border-2 border-red-500 bg-red-500/20">
            <span className="bg-red-600 px-1 text-xs font-medium text-white">{index + 1}</span>
          </span>
        ))}
        {roi && (
          <span style={style(roi)} className="pointer-events-none absolute border-2 border-sky-400 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]">
            <span className="bg-sky-500 px-1 text-xs font-medium text-white">Vùng nhận diện</span>
          </span>
        )}
        {draft && <span className="absolute border-2 border-dashed border-white bg-white/10" style={style([Math.min(draft.x0, draft.x1), Math.min(draft.y0, draft.y1), Math.max(draft.x0, draft.x1), Math.max(draft.y0, draft.y1)])} />}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {zones.map((zone, index) => (
          <span key={zone.join()} className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white pl-2.5 text-sm text-slate-700">
            Vùng {index + 1}
            <button type="button" aria-label={`Xóa vùng ${index + 1}`} onClick={() => setZones((list) => list.filter((_, i) => i !== index))} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:text-red-700">×</button>
          </span>
        ))}
        {roi ? (
          <span className="inline-flex h-8 items-center gap-1 rounded-md border border-sky-200 bg-sky-50 pl-2.5 text-sm text-sky-800">
            Vùng nhận diện
            <button type="button" aria-label="Bỏ vùng nhận diện" onClick={() => setRoi(null)} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-sky-500 hover:text-red-700">×</button>
          </span>
        ) : <span className="text-sm text-slate-500">Nhận diện trên cả khung hình.</span>}
        {!zones.length && <span className="text-sm text-slate-500">Chưa có vùng loại trừ.</span>}
        <span className="flex-1" />
        {changed && <Button variant="ghost" onClick={() => { setZones(camera.exclude_zones || []); setRoi(camera.detect_roi || null) }}>Hoàn tác</Button>}
        <Button variant="primary" icon="save" loading={saving} disabled={!changed} onClick={save}>Lưu</Button>
      </div>
    </div>
  )
}

export default ZoneEditor

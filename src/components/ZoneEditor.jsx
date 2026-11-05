import { useEffect, useRef, useState } from 'react'
import { cameraSnapshot, updateCamera } from '../api/live.js'
import { Button, EmptyState, Spinner, useToast } from '../ui'

const clamp = (value) => Math.min(1, Math.max(0, value))
const round = (value) => Math.round(value * 1000) / 1000
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Draw exclude zones on the camera's latest real frame: detections centred inside a
 * zone (a street sign, a fixed billboard) are ignored from the next session on.
 * Coordinates are normalized, so they match the stream at any resolution.
 */
function ZoneEditor({ camera, onSaved }) {
  const toast = useToast()
  const [snapshot, setSnapshot] = useState(undefined)
  const [zones, setZones] = useState(camera.exclude_zones || [])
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
    if (zone[2] - zone[0] > 0.01 && zone[3] - zone[1] > 0.01) setZones((list) => [...list, zone].slice(0, 16))
  }
  const save = async () => {
    setSaving(true)
    try {
      onSaved(await updateCamera(camera.id, { exclude_zones: zones }))
      toast.success('Đã lưu vùng loại trừ. Áp dụng từ phiên kế tiếp.')
    } catch (error) {
      toast.error(error)
    } finally {
      setSaving(false)
    }
  }
  const style = ([x1, y1, x2, y2]) => ({ left: `${x1 * 100}%`, top: `${y1 * 100}%`, width: `${(x2 - x1) * 100}%`, height: `${(y2 - y1) * 100}%` })
  const changed = !same(zones, camera.exclude_zones || [])

  if (snapshot === undefined) return <p className="flex items-center gap-2 text-sm text-slate-500"><Spinner size="sm" />Đang tải khung hình…</p>
  if (snapshot === null) return <EmptyState compact icon="image" title="Chưa có khung hình nào từ camera này" description="Bật phiên một lúc để có ảnh, rồi quay lại vẽ vùng loại trừ." />
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-slate-500">Kéo trên ảnh để khoanh biển tên đường, bảng quảng cáo cố định… Xe có tâm nằm trong vùng sẽ bị bỏ qua từ phiên kế tiếp. Tối đa 16 vùng.</p>
      <div ref={area} role="presentation" onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} className="relative cursor-crosshair touch-none select-none overflow-hidden rounded-lg bg-slate-900">
        <img alt="Khung hình mới nhất của camera" draggable="false" src={snapshot} className="block w-full" />
        {zones.map((zone, index) => (
          <span key={zone.join()} style={style(zone)} className="absolute flex items-start justify-start border-2 border-red-500 bg-red-500/20">
            <span className="bg-red-600 px-1 text-xs font-medium text-white">{index + 1}</span>
          </span>
        ))}
        {draft && <span className="absolute border-2 border-dashed border-white bg-white/10" style={style([Math.min(draft.x0, draft.x1), Math.min(draft.y0, draft.y1), Math.max(draft.x0, draft.x1), Math.max(draft.y0, draft.y1)])} />}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {zones.map((zone, index) => (
          <span key={zone.join()} className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white pl-2.5 text-sm text-slate-700">
            Vùng {index + 1}
            <button type="button" aria-label={`Xóa vùng ${index + 1}`} onClick={() => setZones((list) => list.filter((_, i) => i !== index))} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:text-red-700">×</button>
          </span>
        ))}
        {!zones.length && <span className="text-sm text-slate-500">Chưa có vùng nào.</span>}
        <span className="flex-1" />
        {changed && <Button variant="ghost" onClick={() => setZones(camera.exclude_zones || [])}>Hoàn tác</Button>}
        <Button variant="primary" icon="save" loading={saving} disabled={!changed} onClick={save}>Lưu vùng loại trừ</Button>
      </div>
    </div>
  )
}

export default ZoneEditor

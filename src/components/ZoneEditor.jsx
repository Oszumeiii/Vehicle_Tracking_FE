import { useEffect, useRef, useState } from 'react'
import { cameraSnapshot, updateCamera } from '../api/live.js'

const clamp = (value) => Math.min(1, Math.max(0, value))
const round = (value) => Math.round(value * 1000) / 1000

/**
 * Draw exclude zones on the camera's latest real frame: detections centred inside a
 * zone (a street sign, a fixed billboard) are ignored from the next session on.
 * Coordinates are normalized, so they match the stream at any resolution.
 */
function ZoneEditor({ camera, onSaved }) {
  const [snapshot, setSnapshot] = useState(undefined)
  const [zones, setZones] = useState(camera.exclude_zones || [])
  const [draft, setDraft] = useState(null)
  const [state, setState] = useState('')
  const area = useRef(null)

  useEffect(() => {
    let url = null
    cameraSnapshot(camera.id)
      .then((value) => {
        url = value
        setSnapshot(value)
      })
      .catch(() => setSnapshot(null))
    return () => url && URL.revokeObjectURL(url)
  }, [camera.id])

  const point = (event) => {
    const rect = area.current.getBoundingClientRect()
    return [clamp((event.clientX - rect.left) / rect.width), clamp((event.clientY - rect.top) / rect.height)]
  }
  const start = (event) => {
    event.preventDefault()
    const [x, y] = point(event)
    setDraft({ x0: x, y0: y, x1: x, y1: y })
  }
  const move = (event) => draft && setDraft({ ...draft, ...Object.fromEntries(['x1', 'y1'].map((k, i) => [k, point(event)[i]])) })
  const finish = () => {
    if (!draft) return
    const zone = [Math.min(draft.x0, draft.x1), Math.min(draft.y0, draft.y1), Math.max(draft.x0, draft.x1), Math.max(draft.y0, draft.y1)].map(round)
    setDraft(null)
    if (zone[2] - zone[0] > 0.01 && zone[3] - zone[1] > 0.01) setZones((list) => [...list, zone].slice(0, 16))
  }
  const save = async () => {
    setState('saving')
    try {
      onSaved(await updateCamera(camera.id, { exclude_zones: zones }))
      setState('saved')
    } catch (error) {
      setState(error.message)
    }
  }
  const style = ([x1, y1, x2, y2]) => ({ left: `${x1 * 100}%`, top: `${y1 * 100}%`, width: `${(x2 - x1) * 100}%`, height: `${(y2 - y1) * 100}%` })

  if (snapshot === undefined) return <p className="live-muted">Đang tải khung hình…</p>
  if (snapshot === null) return <p className="live-empty">Chưa có khung hình nào từ camera này. Bật phiên một lúc để có ảnh rồi quay lại vẽ vùng loại trừ.</p>
  return (
    <div className="zone-editor">
      <p className="live-muted">Kéo chuột trên ảnh để khoanh biển tên đường, bảng quảng cáo cố định… Phát hiện có tâm nằm trong vùng sẽ bị bỏ qua từ phiên kế tiếp.</p>
      <div className="zone-area" onMouseDown={start} onMouseLeave={finish} onMouseMove={move} onMouseUp={finish} ref={area} role="presentation">
        <img alt="Khung hình mới nhất của camera" draggable="false" src={snapshot} />
        {zones.map((zone, index) => <span className="zone-box" key={zone.join()} style={style(zone)}>{index + 1}</span>)}
        {draft && <span className="zone-box draft" style={style([Math.min(draft.x0, draft.x1), Math.min(draft.y0, draft.y1), Math.max(draft.x0, draft.x1), Math.max(draft.y0, draft.y1)])} />}
      </div>
      <div className="zone-list">
        {zones.map((zone, index) => (
          <span className="zone-chip" key={zone.join()}>
            Vùng {index + 1}: [{zone.join(', ')}]
            <button onClick={() => setZones((list) => list.filter((_, i) => i !== index))} type="button">Xóa</button>
          </span>
        ))}
        <button className="live-button primary" disabled={state === 'saving'} onClick={save} type="button">Lưu vùng loại trừ</button>
        {state === 'saved' && <span className="live-muted">Đã lưu; áp dụng từ phiên kế tiếp.</span>}
        {state && !['saving', 'saved'].includes(state) && <span className="live-error">{state}</span>}
      </div>
    </div>
  )
}

export default ZoneEditor

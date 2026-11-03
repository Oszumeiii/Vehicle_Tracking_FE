import { lazy, Suspense } from 'react'
import { headingText } from '../lib/journey.js'

export const CameraMap = lazy(() => import('./CameraMap.jsx'))

export function MapFallback({ height = 320 }) {
  return <div className="camera-map camera-map-loading" style={{ height }}>Đang tải bản đồ…</div>
}

const number = (text) => (text === '' || text === null || text === undefined ? null : Number(text))

/**
 * A camera location being edited: click the map or type coordinates; place name and
 * heading are optional. value: {latitude, longitude, name, heading} or null.
 */
export function LocationEditor({ value, onChange, cameras = [], height = 320 }) {
  const set = (changes) => onChange({ name: '', heading: null, ...value, ...changes })
  const invalid =
    value && (!(value.latitude >= -90 && value.latitude <= 90) || !(value.longitude >= -180 && value.longitude <= 180))
  return (
    <div className="location-editor">
      <p className="live-muted">Bấm lên bản đồ để đặt vị trí camera, hoặc nhập tọa độ.</p>
      <Suspense fallback={<MapFallback height={height} />}>
        <CameraMap cameras={cameras} height={height} label="Chọn vị trí camera" onPick={(position) => set(position)} picked={value} />
      </Suspense>
      <div className="location-fields">
        <label>
          Vĩ độ
          <input inputMode="decimal" onChange={(e) => set({ latitude: number(e.target.value) })} placeholder="-26.9925" step="any" type="number" value={value?.latitude ?? ''} />
        </label>
        <label>
          Kinh độ
          <input inputMode="decimal" onChange={(e) => set({ longitude: number(e.target.value) })} placeholder="-48.6330" step="any" type="number" value={value?.longitude ?? ''} />
        </label>
        <label className="wide">
          Tên địa điểm
          <input maxLength={200} onChange={(e) => set({ name: e.target.value })} placeholder="Ví dụ: Av. Atlântica, Balneário Camboriú" value={value?.name ?? ''} />
        </label>
        <label>
          Hướng quay (°)
          <input max={359} min={0} onChange={(e) => set({ heading: number(e.target.value) })} placeholder="0 = Bắc, 90 = Đông" type="number" value={value?.heading ?? ''} />
        </label>
        {value?.heading !== null && value?.heading !== undefined && <span className="live-muted">Hướng {headingText(value.heading)}</span>}
      </div>
      {invalid && <span className="live-error">Tọa độ không hợp lệ.</span>}
    </div>
  )
}

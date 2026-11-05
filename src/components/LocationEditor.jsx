import { lazy, Suspense } from 'react'
import { headingText } from '../lib/journey.js'
import { Field, Input } from '../ui'

export const CameraMap = lazy(() => import('./CameraMap.jsx'))

export function MapFallback({ height = 320 }) {
  return <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-sm text-slate-500" style={{ height }}>Đang tải bản đồ…</div>
}

const number = (text) => (text === '' || text === null || text === undefined ? null : Number(text))

/**
 * A camera location being edited: click the map or type coordinates; place name and
 * heading are optional. value: {latitude, longitude, name, heading} or null.
 */
export function LocationEditor({ value, onChange, cameras = [], height = 320 }) {
  const set = (changes) => onChange({ name: '', heading: null, ...value, ...changes })
  const badLatitude = value && value.latitude !== null && value.latitude !== undefined && !(value.latitude >= -90 && value.latitude <= 90)
  const badLongitude = value && value.longitude !== null && value.longitude !== undefined && !(value.longitude >= -180 && value.longitude <= 180)
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-slate-500">Bấm lên bản đồ để đặt vị trí, hoặc nhập toạ độ.</p>
      <Suspense fallback={<MapFallback height={height} />}>
        <CameraMap cameras={cameras} height={height} label="Chọn vị trí camera" onPick={(position) => set(position)} picked={value} />
      </Suspense>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Vĩ độ" error={badLatitude ? 'Vĩ độ nằm trong khoảng -90 đến 90.' : undefined}>
          {(props) => <Input {...props} inputMode="decimal" type="number" step="any" placeholder="-26.9925" value={value?.latitude ?? ''} onChange={(e) => set({ latitude: number(e.target.value) })} />}
        </Field>
        <Field label="Kinh độ" error={badLongitude ? 'Kinh độ nằm trong khoảng -180 đến 180.' : undefined}>
          {(props) => <Input {...props} inputMode="decimal" type="number" step="any" placeholder="-48.6330" value={value?.longitude ?? ''} onChange={(e) => set({ longitude: number(e.target.value) })} />}
        </Field>
        <Field label="Tên địa điểm" hint="Không bắt buộc." className="sm:col-span-2">
          {(props) => <Input {...props} maxLength={200} placeholder="VD: Av. Atlântica, Balneário Camboriú" value={value?.name ?? ''} onChange={(e) => set({ name: e.target.value })} />}
        </Field>
        <Field label="Hướng quay (độ)" hint={value?.heading !== null && value?.heading !== undefined && value?.heading !== '' ? `Hướng ${headingText(value.heading)}` : '0 = Bắc, 90 = Đông. Không bắt buộc.'}>
          {(props) => <Input {...props} type="number" min={0} max={359} value={value?.heading ?? ''} onChange={(e) => set({ heading: number(e.target.value) })} />}
        </Field>
      </div>
    </div>
  )
}

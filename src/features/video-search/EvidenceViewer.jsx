import { useRef, useState } from 'react'
import { Checkbox, SegmentedControl } from '../../ui'

const ZOOMS = [
  { value: 'fit', label: 'Vừa khung' },
  { value: '1', label: '1×' },
  { value: '2', label: '2×' },
  { value: '4', label: '4×' },
]

/**
 * Still image of an appearance: the full frame with the plate outlined (optionally dimming the rest),
 * or the plate crop. Zoom 1×–4× scrolls; drag to pan.
 */
export function EvidenceViewer({ mode, segment }) {
  const [zoom, setZoom] = useState('fit')
  const [dim, setDim] = useState(true)
  const [size, setSize] = useState(null)
  const scroller = useRef(null)
  const drag = useRef(null)
  const src = mode === 'scene' ? segment?.frameImage || segment?.cropImage : segment?.cropImage || segment?.frameImage
  const box = mode === 'scene' && segment?.bbox && size
    ? (() => {
        const [x1, y1, x2, y2] = segment.bbox
        return { left: (x1 / size.w) * 100, top: (y1 / size.h) * 100, width: ((x2 - x1) / size.w) * 100, height: ((y2 - y1) / size.h) * 100 }
      })()
    : null
  const scale = zoom === 'fit' ? null : Number(zoom)

  if (!src) return <div className="flex flex-1 items-center justify-center bg-slate-900 text-sm text-slate-400">Lượt này không có ảnh.</div>

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-slate-900">
      <div
        ref={scroller}
        className={`flex min-h-0 flex-1 overflow-auto ${scale ? 'cursor-grab active:cursor-grabbing' : ''}`}
        onPointerDown={(event) => { if (scale && scroller.current) drag.current = { x: event.clientX, y: event.clientY, left: scroller.current.scrollLeft, top: scroller.current.scrollTop } }}
        onPointerMove={(event) => {
          if (!drag.current || !scroller.current) return
          scroller.current.scrollLeft = drag.current.left - (event.clientX - drag.current.x)
          scroller.current.scrollTop = drag.current.top - (event.clientY - drag.current.y)
        }}
        onPointerUp={() => { drag.current = null }}
        onPointerLeave={() => { drag.current = null }}
      >
        <div className="relative m-auto" style={scale && size ? { width: size.w * scale, height: size.h * scale } : undefined}>
          <img
            key={src}
            src={src}
            alt={mode === 'scene' ? 'Khung hình lúc phát hiện biển số' : `Ảnh biển số ${segment?.plate || ''}`}
            draggable={false}
            onLoad={(event) => setSize({ w: event.currentTarget.naturalWidth, h: event.currentTarget.naturalHeight })}
            className={scale ? 'block h-full w-full' : 'block max-h-[60vh] max-w-full object-contain'}
            style={{ imageRendering: mode === 'crop' && scale > 1 ? 'pixelated' : 'auto' }}
          />
          {box && (
            <div
              className="pointer-events-none absolute rounded-sm border-2 border-blue-400"
              style={{
                left: `${box.left}%`, top: `${box.top}%`, width: `${box.width}%`, height: `${box.height}%`,
                boxShadow: dim ? '0 0 0 9999px rgb(15 23 42 / 0.6)' : undefined,
              }}
            />
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-slate-800 bg-slate-900 px-3 py-2 text-slate-200">
        <SegmentedControl size="sm" label="Thu phóng" options={ZOOMS} value={zoom} onChange={setZoom} className="border-slate-700 bg-slate-800 [&_[aria-checked=false]]:text-slate-300" />
        {mode === 'scene' && segment?.bbox && (
          <Checkbox label="Làm tối xung quanh biển số" checked={dim} onChange={(event) => setDim(event.target.checked)} className="text-sm text-slate-200" />
        )}
      </div>
    </div>
  )
}

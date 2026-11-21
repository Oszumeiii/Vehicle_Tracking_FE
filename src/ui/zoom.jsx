import { useEffect, useRef, useState } from 'react'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { FIT, focusView, panBy, viewTransform, zoomAt } from '../lib/zoom'
import { cx } from './cx'

const STEP = 1.5

function ToolButton({ icon, label, onClick, disabled }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-8 w-8 items-center justify-center rounded text-white hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40 max-md:h-10 max-md:w-10"
    >
      <MaterialIcon name={icon} className="text-[16px]" />
    </button>
  )
}

/**
 * Zoom and pan for a picture or video that fills its frame. While `enabled`: wheel or pinch to
 * zoom, drag to move, double-click to zoom in or back out, keys + − 0 (arrow keys move with
 * `arrowPan`). Disabled, the content is shown as is.
 *
 * `focus`, a box in fractions of the content ([x1, y1, x2, y2]), starts the view centred on it;
 * `resetKey` changing goes back to that start. `overlay` (a node, or a function of the view) is
 * drawn over the content and zooms with it (e.g. a plate outline). Fill the frame with the content (h-full w-full). `focusable`
 * keeps it in the tab order while disabled (a player handling keys around it).
 */
export function ZoomPan({ enabled = true, focusable, max = 6, focus = null, resetKey, label = 'Ảnh', overlay, arrowPan = false, className, children }) {
  const frame = useRef(null)
  const pointers = useRef(new Map())
  const focusKey = Array.isArray(focus) ? focus.map((v) => Math.round(v * 1e4)).join(',') : ''
  const start = () => (enabled && focus ? focusView(focus, { max }) : FIT)
  const [view, setView] = useState(start)
  // Back to the start when the content, its focus or the enabled state changes (set while
  // rendering, React's pattern for state that resets with a prop).
  const signature = `${enabled}|${focusKey}|${String(resetKey)}|${max}`
  const [seen, setSeen] = useState(signature)
  if (seen !== signature) {
    setSeen(signature)
    setView(start())
  }

  useEffect(() => {
    const element = frame.current
    if (!enabled || !element) return undefined
    // Not a React handler: React's wheel listener is passive and could not stop the page scrolling.
    const onWheel = (event) => {
      event.preventDefault()
      const rect = element.getBoundingClientRect()
      const lines = event.deltaMode === 1 ? 33 : 1
      const factor = Math.exp(-event.deltaY * lines * 0.0015)
      setView((current) => zoomAt(current, factor, (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height, max))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [enabled, max])

  const fraction = (event) => {
    const rect = frame.current.getBoundingClientRect()
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height }
  }

  const onPointerDown = (event) => {
    if (!enabled || event.button > 0) return
    frame.current.setPointerCapture?.(event.pointerId)
    pointers.current.set(event.pointerId, fraction(event))
  }
  const onPointerMove = (event) => {
    const previous = pointers.current.get(event.pointerId)
    if (!enabled || !previous) return
    const now = fraction(event)
    const others = [...pointers.current.entries()].filter(([id]) => id !== event.pointerId).map(([, point]) => point)
    pointers.current.set(event.pointerId, now)
    if (others.length === 0) {
      setView((current) => panBy(current, now.x - previous.x, now.y - previous.y, max))
    } else if (others.length === 1) {
      // Pinch: zoom by how much the two fingers spread, around their midpoint, and follow it.
      const [other] = others
      const before = Math.hypot(previous.x - other.x, previous.y - other.y)
      const after = Math.hypot(now.x - other.x, now.y - other.y)
      if (before > 0.005) {
        const mid = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 }
        setView((current) => panBy(zoomAt(current, after / before, mid.x, mid.y, max), (now.x - previous.x) / 2, (now.y - previous.y) / 2, max))
      }
    }
  }
  const onPointerEnd = (event) => { pointers.current.delete(event.pointerId) }

  const onDoubleClick = (event) => {
    if (!enabled) return
    const point = fraction(event)
    setView((current) => (current.scale > 1.01 ? FIT : zoomAt(current, 2.5, point.x, point.y, max)))
  }

  const onKeyDown = (event) => {
    if (!enabled || event.ctrlKey || event.metaKey || event.altKey) return
    const step = 0.1 / view.scale
    const moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }
    if (event.key === '+' || event.key === '=') setView((current) => zoomAt(current, STEP, 0.5, 0.5, max))
    else if (event.key === '-' || event.key === '_') setView((current) => zoomAt(current, 1 / STEP, 0.5, 0.5, max))
    else if (event.key === '0') setView(start())
    else if (arrowPan && moves[event.key] && view.scale > 1) setView((current) => panBy(current, ...moves[event.key], max))
    else return
    event.preventDefault()
    event.stopPropagation()
  }

  const zoomed = view.scale > 1.001
  return (
    <div
      ref={frame}
      role={enabled || focusable ? 'group' : undefined}
      aria-label={enabled ? `${label}. Cuộn chuột hoặc chụm hai ngón để phóng to, kéo để di chuyển, phím + − 0` : focusable ? label : undefined}
      tabIndex={enabled || focusable ? 0 : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onDoubleClick={onDoubleClick}
      onKeyDown={onKeyDown}
      className={cx(
        'absolute inset-0 overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-400',
        enabled && (zoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'),
        className,
      )}
      style={{ touchAction: enabled ? 'none' : undefined }}
    >
      <div className="absolute inset-0 origin-top-left" style={{ transform: viewTransform(view) }}>
        {children}
        {typeof overlay === 'function' ? overlay(view) : overlay}
      </div>
      {enabled && (
        <div
          className="absolute right-2 top-2 flex items-center gap-0.5 rounded-md bg-slate-900/75 p-0.5 text-white shadow"
          onPointerDown={(event) => event.stopPropagation()}
          onDoubleClick={(event) => event.stopPropagation()}
        >
          <ToolButton icon="zoom_out" label="Thu nhỏ (−)" disabled={!zoomed} onClick={() => setView((current) => zoomAt(current, 1 / STEP, 0.5, 0.5, max))} />
          <span className="min-w-[3.25rem] text-center text-sm tabular" aria-live="polite">{Math.round(view.scale * 100)}%</span>
          <ToolButton icon="zoom_in" label="Phóng to (+)" disabled={view.scale >= max - 0.001} onClick={() => setView((current) => zoomAt(current, STEP, 0.5, 0.5, max))} />
          <ToolButton icon="center_focus_strong" label={focus ? 'Về chỗ biển số (0)' : 'Vừa khung (0)'} onClick={() => setView(start())} />
        </div>
      )}
    </div>
  )
}

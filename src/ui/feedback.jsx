import { MaterialIcon } from '../components/common/MaterialIcon'
import { CONFIDENCE_STATUS, describe } from '../lib/labels'
import { formatNumber } from '../lib/format'
import { cx } from './cx'

/** Status, loading, empty and error displays. */


const TONES = {
  neutral: 'bg-slate-100 text-slate-700',
  info: 'bg-blue-50 text-blue-700',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-800',
  danger: 'bg-red-50 text-red-700',
}

const DOTS = {
  neutral: 'bg-slate-400',
  info: 'bg-blue-600',
  success: 'bg-emerald-600',
  warning: 'bg-amber-500',
  danger: 'bg-red-600',
}

export function Badge({ tone = 'neutral', dot = false, className, children, title }) {
  return (
    <span title={title} className={cx('inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-xs font-medium', TONES[tone], className)}>
      {dot && <span className={cx('h-1.5 w-1.5 rounded-full', DOTS[tone])} aria-hidden="true" />}
      {children}
    </span>
  )
}

/** Coloured dot with a text label beside it (colour is never the only signal). */
export function StatusDot({ tone = 'neutral', label, className }) {
  return (
    <span className={cx('inline-flex min-w-0 items-center gap-1.5 text-sm text-slate-600', className)}>
      <span className={cx('h-2 w-2 shrink-0 rounded-full', DOTS[tone])} aria-hidden="true" />
      <span className="truncate">{label}</span>
    </span>
  )
}

/** Badge for a backend enum value, using a map from lib/labels.js. */
export function StatusBadge({ map, value, dot = true }) {
  const { label, tone } = describe(map, value)
  return <Badge tone={tone} dot={dot}>{label}</Badge>
}

export function PlateBadge({ plate, size = 'md', className }) {
  if (!plate) return <span className={cx('font-mono text-slate-400', className)} title="Không đọc được biển số">—</span>
  return (
    <span
      className={cx(
        'inline-flex items-center whitespace-nowrap rounded border border-slate-300 bg-white font-mono font-semibold tracking-wide text-slate-900',
        size === 'lg' ? 'h-8 px-2.5 text-lg' : size === 'sm' ? 'h-6 px-1.5 text-sm' : 'h-7 px-2 text-base',
        className,
      )}
    >
      {plate}
    </span>
  )
}

export function ConfidenceBadge({ status, confidence }) {
  const { label, tone } = describe(CONFIDENCE_STATUS, status)
  return (
    <Badge tone={tone} dot title={Number.isFinite(confidence) ? 'Điểm OCR do mô hình trả về, không phải xác suất đọc đúng.' : undefined}>
      {label}
      {Number.isFinite(confidence) && <span className="font-mono tabular">{formatNumber(confidence, 2)}</span>}
    </Badge>
  )
}

export function Spinner({ size = 'md', className, label = 'Đang tải' }) {
  const dims = size === 'sm' ? 'h-4 w-4 border-2' : 'h-5 w-5 border-2'
  return <span role="status" aria-label={label} className={cx('inline-block shrink-0 animate-spin rounded-full border-current border-r-transparent', dims, className)} />
}

export function Skeleton({ className }) {
  return <div aria-hidden="true" className={cx('rounded-md bg-slate-200/70', className)} />
}

/** Placeholder rows for a list or table while it loads. */
export function SkeletonList({ rows = 5, className }) {
  return (
    <div role="status" aria-label="Đang tải" className={cx('flex flex-col gap-2', className)}>
      {Array.from({ length: rows }, (_, index) => <Skeleton key={index} className="h-12" />)}
    </div>
  )
}

export function EmptyState({ icon = 'info', title, description, action, compact = false }) {
  return (
    <div className={cx('flex flex-col items-center justify-center gap-1.5 px-4 text-center', compact ? 'py-6' : 'py-12')}>
      <MaterialIcon name={icon} className="mb-1 text-[20px] text-slate-400" />
      <p className="text-base font-medium text-slate-900">{title}</p>
      {description && <p className="max-w-md text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry, title = 'Không tải được dữ liệu', compact = false }) {
  return (
    <div role="alert" className={cx('flex flex-col items-center justify-center gap-1.5 px-4 text-center', compact ? 'py-6' : 'py-12')}>
      <MaterialIcon name="error" className="mb-1 text-[20px] text-red-600" />
      <p className="text-base font-medium text-slate-900">{title}</p>
      <p className="max-w-md text-sm text-slate-500">{error?.message || 'Lỗi không xác định.'}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50">
          <MaterialIcon name="refresh" className="text-[16px]" />
          Thử lại
        </button>
      )}
    </div>
  )
}

/** Inline message inside a page or form. */
export function Notice({ tone = 'info', title, children, action, className }) {
  const icon = { info: 'info', success: 'check_circle', warning: 'error', danger: 'error', neutral: 'info' }[tone]
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cx('flex items-start gap-2.5 rounded-md px-3 py-2.5 text-sm', TONES[tone], className)}>
      <MaterialIcon name={icon} className="mt-0.5 text-[16px]" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : undefined}>{children}</div>}
      </div>
      {action}
    </div>
  )
}

/** Renders loading / error / empty / content for a TanStack Query result. */
export function QueryState({ query, isEmpty, empty, loading, children }) {
  if (query.isPending) return loading || <SkeletonList />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  if (isEmpty?.(query.data)) return empty || <EmptyState title="Chưa có dữ liệu" />
  return children(query.data)
}

/** Labelled number for summaries: label on top, value below. */
export function Stat({ label, value, hint, tone }) {
  return (
    <div className="min-w-0" title={hint}>
      <dt className="truncate text-xs text-slate-500">{label}</dt>
      <dd className={cx('mt-0.5 truncate font-mono text-base tabular', value === '—' || value == null ? 'text-slate-400' : tone === 'warning' ? 'text-amber-700' : 'text-slate-900')}>
        {value ?? '—'}
      </dd>
    </div>
  )
}

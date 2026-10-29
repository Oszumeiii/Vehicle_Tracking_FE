import { createPortal } from 'react-dom'
import { useModalDialog } from './useModalDialog'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { CONFIDENCE_STATUS, describe } from '../lib/labels'

/** Shared building blocks; every screen composes these instead of restyling its own. */

const cx = (...classes) => classes.filter(Boolean).join(' ')

const BUTTON_VARIANTS = {
  primary: 'bg-primary-container text-white hover:bg-primary border-transparent',
  secondary: 'bg-white text-on-surface border-slate-300 hover:bg-slate-50',
  ghost: 'bg-transparent text-secondary border-transparent hover:bg-slate-100 hover:text-on-surface',
  danger: 'bg-error text-white border-transparent hover:bg-red-800',
}

export function Button({ variant = 'primary', size = 'md', icon, loading = false, disabled = false, className, children, ...props }) {
  const sizes = size === 'sm' ? 'px-2.5 py-1.5 text-xs gap-1' : 'px-3.5 py-2 text-sm gap-1.5'
  return (
    <button
      type="button"
      className={cx(
        'min-h-11 inline-flex items-center justify-center rounded-lg border font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        sizes,
        BUTTON_VARIANTS[variant],
        className,
      )}
      {...props}
      disabled={loading || disabled}
      aria-busy={loading || undefined}
    >
      {loading ? <Spinner size="sm" /> : icon && <MaterialIcon name={icon} className="text-[18px]" />}
      {children}
    </button>
  )
}

export function IconButton({ icon, label, className, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx('min-w-11 min-h-11 p-1.5 rounded-lg text-secondary hover:bg-slate-100 hover:text-on-surface cursor-pointer disabled:opacity-50', className)}
      {...props}
    >
      <MaterialIcon name={icon} className="text-[20px]" />
    </button>
  )
}

export function Card({ title, icon, actions, className, bodyClassName, children }) {
  return (
    <section className={cx('bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100">
          <h2 className="flex items-center gap-2 font-headline-sm text-headline-sm text-on-surface">
            {icon && <MaterialIcon name={icon} className="text-[18px] text-primary" />}
            {title}
          </h2>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cx('p-4', bodyClassName)}>{children}</div>
    </section>
  )
}

export function PageHeader({ title, description, icon, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
      <div>
        <h1 className="flex items-center gap-2 font-headline-lg text-headline-lg text-on-surface">
          {icon && <MaterialIcon name={icon} className="text-[24px] text-primary" />}
          {title}
        </h1>
        {description && <p className="text-sm text-secondary mt-1">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

const TONES = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
}

export function Badge({ tone = 'neutral', className, children }) {
  return (
    <span className={cx('inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-semibold whitespace-nowrap', TONES[tone], className)}>
      {children}
    </span>
  )
}

/** Badge for a backend enum value, using a map from lib/labels.js. */
export function StatusBadge({ map, value }) {
  const { label, tone } = describe(map, value)
  return <Badge tone={tone}>{label}</Badge>
}

export function PlateBadge({ plate, className }) {
  return (
    <span className={cx('inline-block px-2 py-0.5 rounded-md border-2 border-slate-800 bg-white font-mono font-bold tracking-wider text-slate-900', className)}>
      {plate || 'CHƯA RÕ'}
    </span>
  )
}

export function ConfidenceBadge({ status, confidence }) {
  const { label, tone } = describe(CONFIDENCE_STATUS, status)
  return (
    <Badge tone={tone}>
      {label}
      {Number.isFinite(confidence) && <span title="Điểm OCR do mô hình trả về; không phải xác suất đọc đúng." className="font-mono font-normal">Điểm OCR: {confidence.toFixed(3)}</span>}
    </Badge>
  )
}

export function Spinner({ size = 'md', className }) {
  const dims = size === 'sm' ? 'w-4 h-4 border-2' : 'w-6 h-6 border-[3px]'
  return <span role="status" aria-label="Đang tải" className={cx('inline-block rounded-[50%] border-current border-r-transparent animate-spin', dims, className)} />
}

export function Skeleton({ className }) {
  return <div className={cx('animate-pulse bg-slate-200 rounded-lg', className)} />
}

export function EmptyState({ icon = 'inbox', title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-2 py-10 px-4">
      <MaterialIcon name={icon} className="text-[40px] text-slate-300" />
      <p className="font-semibold text-on-surface">{title}</p>
      {description && <p className="text-sm text-secondary max-w-md">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center text-center gap-2 py-10 px-4">
      <MaterialIcon name="error" className="text-[40px] text-red-400" />
      <p className="font-semibold text-on-surface">Không tải được dữ liệu</p>
      <p className="text-sm text-secondary max-w-md">{error?.message || 'Lỗi không xác định.'}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" icon="refresh" onClick={onRetry} className="mt-2">
          Thử lại
        </Button>
      )}
    </div>
  )
}

/** Renders loading / error / empty / content for a TanStack Query result. */
export function QueryState({ query, isEmpty, empty, loading, children }) {
  if (query.isPending) return loading || <div className="flex justify-center py-10"><Spinner /></div>
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  if (isEmpty?.(query.data)) return empty || <EmptyState title="Chưa có dữ liệu" />
  return children(query.data)
}

export function Modal({ open, onClose, title, footer, size = 'md', children }) {
  const dialogRef = useModalDialog(open)
  if (!open) return null
  const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size]
  return createPortal(
    <dialog ref={dialogRef} aria-label={typeof title === 'string' ? title : 'Hộp thoại'} onCancel={(event) => { event.preventDefault(); onClose?.() }} className={cx('ui-dialog p-0 border-0 bg-transparent w-[calc(100%-2rem)]', width)} onClick={(event) => { if (event.target === event.currentTarget) onClose?.() }}>
      <div
        role="document"
        className={cx('w-full bg-white rounded-xl shadow-2xl flex flex-col max-h-[90vh]', width)}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
          <h2 className="font-headline-sm text-headline-sm">{title}</h2>
          <IconButton icon="close" label="Đóng" onClick={onClose} />
        </header>
        <div className="p-3 sm:p-5 overflow-y-auto min-h-0">{children}</div>
        {footer && <footer className="flex justify-end gap-2 px-5 py-3 border-t border-slate-100">{footer}</footer>}
      </div>
    </dialog>, document.body
  )
}

export function ConfirmDialog({ open, title = 'Xác nhận', message, confirmLabel = 'Đồng ý', danger = false, loading, onConfirm, onCancel }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>Huỷ</Button>
          <Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <p className="text-sm text-on-surface-variant">{message}</p>
    </Modal>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="flex gap-1 border-b border-slate-200 overflow-x-auto">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={cx(
            'px-3 py-2 -mb-px border-b-2 text-sm whitespace-nowrap cursor-pointer',
            value === tab.value ? 'border-primary text-primary font-semibold' : 'border-transparent text-secondary hover:text-on-surface',
          )}
        >
          {tab.label}
          {tab.count !== undefined && <span className="ml-1.5 text-xs text-secondary">({tab.count})</span>}
        </button>
      ))}
    </div>
  )
}

export { ToastProvider, useToast } from './toast'

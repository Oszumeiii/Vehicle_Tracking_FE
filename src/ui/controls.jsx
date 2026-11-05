import { forwardRef, useId } from 'react'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { Spinner } from './feedback'
import { cx } from './cx'

export { cx }

/** Buttons and form controls. Controls are 36px tall (44px on touch-size screens). */


const BUTTON_VARIANTS = {
  primary: 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700 hover:border-blue-700',
  secondary: 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50 hover:border-slate-400',
  ghost: 'bg-transparent text-slate-700 border-transparent hover:bg-slate-100',
  danger: 'bg-red-600 text-white border-red-600 hover:bg-red-700 hover:border-red-700',
  'danger-ghost': 'bg-transparent text-red-700 border-transparent hover:bg-red-50',
}

const BUTTON_SIZES = {
  sm: 'h-8 max-md:h-10 px-2.5 gap-1.5 text-sm',
  md: 'h-9 max-md:h-11 px-3.5 gap-2 text-base',
}

export const Button = forwardRef(function Button(
  { variant = 'secondary', size = 'md', icon, iconRight, loading = false, disabled = false, className, children, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md border font-medium transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50',
        BUTTON_SIZES[size],
        BUTTON_VARIANTS[variant],
        className,
      )}
      {...props}
      disabled={loading || disabled}
      aria-busy={loading || undefined}
    >
      {loading ? <Spinner size="sm" /> : icon && <MaterialIcon name={icon} className="text-[16px]" />}
      {children}
      {iconRight && !loading && <MaterialIcon name={iconRight} className="text-[16px]" />}
    </button>
  )
})

/** Icon-only button; `label` is both the accessible name and the tooltip. */
export const IconButton = forwardRef(function IconButton({ icon, label, size = 'md', tone, className, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        size === 'sm' ? 'h-8 w-8 max-md:h-10 max-md:w-10' : 'h-9 w-9 max-md:h-11 max-md:w-11',
        tone === 'danger' ? 'text-slate-500 hover:bg-red-50 hover:text-red-700' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
        className,
      )}
      {...props}
    >
      <MaterialIcon name={icon} className="text-[16px]" />
    </button>
  )
})

const CONTROL = cx(
  'block w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 py-0 text-base text-slate-900 shadow-none',
  'h-9 max-md:h-11 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20',
  'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
  'aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-500/20',
)

export const Input = forwardRef(function Input({ className, icon, ...props }, ref) {
  if (!icon) return <input ref={ref} className={cx(CONTROL, className)} {...props} />
  return (
    <div className="relative min-w-0">
      <MaterialIcon name={icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[16px] text-slate-400" />
      <input ref={ref} className={cx(CONTROL, 'pl-9', className)} {...props} />
    </div>
  )
})

/** Plate entry: monospace, uppercase as typed, no autocorrect. */
export const PlateInput = forwardRef(function PlateInput({ value, onChange, className, icon = 'search', ...props }, ref) {
  return (
    <Input
      ref={ref}
      icon={icon}
      value={value}
      onChange={(event) => onChange(event.target.value.toUpperCase())}
      autoComplete="off"
      autoCapitalize="characters"
      spellCheck={false}
      className={cx('font-mono tracking-wide placeholder:font-sans placeholder:tracking-normal', className)}
      {...props}
    />
  )
})

export const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <select ref={ref} className={cx(CONTROL, 'pr-8', className)} {...props}>
      {children}
    </select>
  )
})

export const Textarea = forwardRef(function Textarea({ className, rows = 3, ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={cx(CONTROL, 'h-auto max-md:h-auto py-2', className)} {...props} />
})

/**
 * Label + control + hint/error. The child control gets id, aria-invalid and aria-describedby.
 * Pass a render function to receive those props: <Field label="…">{(p) => <Input {...p} />}</Field>
 */
export function Field({ label, hint, error, required, className, children }) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  const controlProps = { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy, required }
  return (
    <div className={cx('flex min-w-0 flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-slate-700">
          {label}
          {required && <span className="text-red-600"> *</span>}
        </label>
      )}
      {typeof children === 'function' ? children(controlProps) : children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-red-700">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-slate-500">{hint}</p>
      ) : null}
    </div>
  )
}

export function Checkbox({ label, hint, className, ...props }) {
  return (
    <label className={cx('inline-flex min-h-9 items-start gap-2 text-base text-slate-700', props.disabled && 'opacity-50', className)} title={hint}>
      <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600/30" {...props} />
      <span>{label}</span>
    </label>
  )
}

/** Small exclusive choice, e.g. view modes. options: [{ value, label, icon? }] */
export function SegmentedControl({ options, value, onChange, label, className, size = 'md' }) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('inline-flex rounded-md border border-slate-300 bg-slate-100 p-0.5', className)}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            title={option.hint}
            className={cx(
              'inline-flex items-center gap-1.5 rounded px-3 font-medium transition-colors',
              size === 'sm' ? 'h-7 text-sm max-md:h-9' : 'h-8 text-sm max-md:h-10',
              active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900',
            )}
          >
            {option.icon && <MaterialIcon name={option.icon} className="text-[16px]" />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

/** Hidden file picker opened by a button. */
export function FileButton({ accept, onFile, children, ...buttonProps }) {
  const id = useId()
  return (
    <>
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onFile(file)
          event.target.value = ''
        }}
      />
      <Button {...buttonProps} onClick={() => document.getElementById(id)?.click()}>{children}</Button>
    </>
  )
}

import { useEffect } from 'react'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { cx } from './cx'

/** Page frame, cards, tabs, tables and detail lists. */

const APP_NAME = 'Vehicle Tracking'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])
}

/** Scrollable page body with the standard gutters (24px desktop, 16px phone). */
export function Page({ title, description, actions, children, className, wide = false, fill = false }) {
  usePageTitle(typeof title === 'string' ? title : undefined)
  return (
    <div className={cx('min-h-0 flex-1', fill ? 'flex flex-col overflow-hidden' : 'overflow-y-auto')}>
      <div className={cx('mx-auto w-full px-4 py-5 md:px-6 md:py-6', wide ? 'max-w-none' : 'max-w-7xl', fill && 'flex min-h-0 flex-1 flex-col', className)}>
        {title && <PageHeader title={title} description={description} actions={actions} />}
        {children}
      </div>
    </div>
  )
}

export function PageHeader({ title, description, actions, className }) {
  return (
    <div className={cx('mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between', className)}>
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Card({ title, description, actions, className, bodyClassName, children, padded = true }) {
  return (
    <section className={cx('min-w-0 rounded-lg border border-slate-200 bg-white', className)}>
      {(title || actions) && (
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-200 px-4 py-2.5">
          <div className="min-w-0">
            {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
            {description && <p className="text-sm text-slate-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cx(padded && 'p-4', bodyClassName)}>{children}</div>
    </section>
  )
}

/** Filter row: wraps on small screens, aligns controls on their bottom edge. */
export function Toolbar({ children, className, ...props }) {
  return <div className={cx('flex flex-wrap items-end gap-3', className)} {...props}>{children}</div>
}

/** tabs: [{ value, label, count?, icon? }]. Arrow keys move between tabs. */
export function Tabs({ tabs, value, onChange, label, className }) {
  const move = (event, index) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const last = tabs.length - 1
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? last : event.key === 'ArrowRight' ? (index === last ? 0 : index + 1) : (index === 0 ? last : index - 1)
    onChange(tabs[next].value)
    event.currentTarget.parentElement?.children[next]?.focus()
  }
  return (
    <div role="tablist" aria-label={label} className={cx('flex gap-1 overflow-x-auto border-b border-slate-200', className)}>
      {tabs.map((tab, index) => {
        const active = value === tab.value
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={(event) => move(event, index)}
            className={cx(
              '-mb-px inline-flex h-10 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-base transition-colors max-md:h-11',
              active ? 'border-blue-600 font-medium text-slate-900' : 'border-transparent text-slate-600 hover:text-slate-900',
            )}
          >
            {tab.icon && <MaterialIcon name={tab.icon} className="text-[16px]" />}
            {tab.label}
            {tab.count !== undefined && tab.count !== null && (
              <span className={cx('rounded px-1.5 text-xs tabular', active ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600')}>{tab.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** Side navigation for sub-sections (Quản lý). items: [{ value, label, icon }] */
export function SubNav({ items, value, onChange, label }) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto md:flex-col">
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange(item.value)}
            className={cx(
              'inline-flex h-9 shrink-0 items-center gap-2.5 rounded-md px-3 text-base transition-colors max-md:h-11',
              active ? 'bg-slate-100 font-medium text-slate-900' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
            )}
          >
            <MaterialIcon name={item.icon} className="text-[16px]" />
            {item.label}
          </button>
        )
      })}
    </nav>
  )
}

/** Term/value pairs for detail panels. items: [[label, value], …]; falsy values show "—". */
export function DetailList({ items, className }) {
  return (
    <dl className={cx('grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-4 gap-y-2 text-base', className)}>
      {items.filter(Boolean).map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="text-slate-500">{term}</dt>
          <dd className={cx('min-w-0 break-words', value === null || value === undefined || value === '' ? 'text-slate-400' : 'text-slate-900')}>
            {value === null || value === undefined || value === '' ? '—' : value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Table shell with sticky header. Cells use <Th>/<Td>; rows use <Tr onClick selected>. */
export function Table({ children, className, label }) {
  return (
    <div className={cx('min-w-0 overflow-x-auto', className)}>
      <table aria-label={label} className="w-full border-collapse text-left text-base">{children}</table>
    </div>
  )
}

export function Th({ children, align = 'left', className, ...props }) {
  return (
    <th
      scope="col"
      className={cx('sticky top-0 z-10 whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500', align === 'right' && 'text-right', className)}
      {...props}
    >
      {children}
    </th>
  )
}

export function Td({ children, align = 'left', className, ...props }) {
  return <td className={cx('border-b border-slate-100 px-3 py-2.5 align-middle', align === 'right' && 'text-right tabular', className)} {...props}>{children}</td>
}

export function Tr({ children, onClick, selected, className, ...props }) {
  return (
    <tr
      onClick={onClick}
      onKeyDown={onClick ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onClick() } } : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-selected={onClick ? Boolean(selected) : undefined}
      className={cx(onClick && 'cursor-pointer hover:bg-slate-50 focus-visible:bg-slate-50', selected && 'bg-blue-50/60 hover:bg-blue-50/60', className)}
      {...props}
    >
      {children}
    </tr>
  )
}

import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { useModalDialog } from './useModalDialog'
import { useMediaQuery } from './useMediaQuery'
import { Button, IconButton } from './controls'
import { cx } from './cx'

/** Modal, confirm, side drawer (bottom sheet on phones) and the ⋯ action menu. */

function focusFirstField(dialog) {
  const target = dialog?.querySelector('[data-autofocus], input:not([type=hidden]):not([disabled]), select, textarea')
  if (target instanceof HTMLElement) target.focus({ preventScroll: true })
}

export function Modal({ open, onClose, title, description, footer, size = 'md', children }) {
  const dialogRef = useModalDialog(open)
  useEffect(() => { if (open) focusFirstField(dialogRef.current) }, [open, dialogRef])
  if (!open) return null
  const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size]
  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label={typeof title === 'string' ? title : 'Hộp thoại'}
      onCancel={(event) => { event.preventDefault(); onClose?.() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose?.() }}
      className={cx('ui-dialog w-[calc(100%-2rem)]', width)}
    >
      <div role="document" className="flex max-h-[90dvh] w-full flex-col rounded-lg bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <IconButton icon="close" label="Đóng" onClick={onClose} className="-mr-2" />
        </header>
        <div className="min-h-0 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3">{footer}</footer>}
      </div>
    </dialog>,
    document.body,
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
          <Button onClick={onCancel} data-autofocus>Huỷ</Button>
          <Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="text-base text-slate-700">{message}</div>
    </Modal>
  )
}

/** Panel from the right edge on desktop; a bottom sheet below 768px. */
export function Drawer({ open, onClose, title, description, actions, footer, width = 'md', children }) {
  const desktop = useMediaQuery('(min-width: 768px)')
  const dialogRef = useModalDialog(open)
  useEffect(() => { if (open) focusFirstField(dialogRef.current) }, [open, dialogRef])
  if (!open) return null
  const size = { md: 'md:w-[30rem]', lg: 'md:w-[40rem]', xl: 'md:w-[52rem]' }[width]
  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label={typeof title === 'string' ? title : 'Bảng chi tiết'}
      onCancel={(event) => { event.preventDefault(); onClose?.() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose?.() }}
      className={desktop ? cx('ui-drawer', size) : 'ui-dialog mb-0 w-full max-w-none'}
    >
      <div className={cx('flex w-full flex-col bg-white shadow-2xl', desktop ? 'h-full' : 'max-h-[88dvh] rounded-t-lg')}>
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-slate-900">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <div className="flex items-center gap-1">
            {actions}
            <IconButton icon="close" label="Đóng" onClick={onClose} className="-mr-2" />
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3">{footer}</footer>}
      </div>
    </dialog>,
    document.body,
  )
}

/**
 * ⋯ menu. items: [{ label, icon?, onClick, danger?, disabled?, hint?, checked? }] — `checked` renders a toggle row.
 */
export function Menu({ items, label = 'Thêm thao tác', icon = 'more', align = 'right', button }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return undefined
    const close = (event) => { if (!rootRef.current?.contains(event.target)) setOpen(false) }
    const onKey = (event) => {
      if (event.key === 'Escape') { setOpen(false); rootRef.current?.querySelector('button')?.focus() }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const entries = [...rootRef.current.querySelectorAll('[role^="menuitem"]:not([disabled])')]
        const index = entries.indexOf(document.activeElement)
        const next = event.key === 'ArrowDown' ? (index + 1) % entries.length : (index - 1 + entries.length) % entries.length
        entries[next]?.focus()
      }
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', onKey)
    requestAnimationFrame(() => rootRef.current?.querySelector('[role^="menuitem"]:not([disabled])')?.focus())
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      {button ? (
        button({ open, toggle: () => setOpen((value) => !value), 'aria-expanded': open, 'aria-controls': menuId, 'aria-haspopup': 'menu' })
      ) : (
        <IconButton icon={icon} label={label} aria-expanded={open} aria-controls={menuId} aria-haspopup="menu" onClick={() => setOpen((value) => !value)} />
      )}
      {open && (
        <div id={menuId} role="menu" aria-label={label} className={cx('absolute top-full z-30 mt-1 min-w-52 rounded-lg border border-slate-200 bg-white py-1 shadow-lg', align === 'right' ? 'right-0' : 'left-0')}>
          {items.filter(Boolean).map((item) => (
            <button
              key={item.label}
              type="button"
              role={item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
              aria-checked={item.checked === undefined ? undefined : item.checked}
              disabled={item.disabled}
              title={item.hint}
              onClick={() => { setOpen(false); item.onClick?.() }}
              className={cx(
                'flex w-full items-center gap-2.5 px-3 py-2 text-left text-base max-md:min-h-11 disabled:cursor-not-allowed disabled:opacity-40',
                item.danger ? 'text-red-700 hover:bg-red-50 focus:bg-red-50' : 'text-slate-800 hover:bg-slate-50 focus:bg-slate-50',
                'focus:outline-none',
              )}
            >
              {item.checked !== undefined ? (
                <span className={cx('flex h-4 w-4 items-center justify-center rounded border', item.checked ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300')}>
                  {item.checked && <MaterialIcon name="check" className="text-[12px]" strokeWidth={2.5} />}
                </span>
              ) : (
                item.icon && <MaterialIcon name={item.icon} className="text-[16px] text-current opacity-80" />
              )}
              <span className="flex-1">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

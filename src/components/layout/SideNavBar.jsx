import { NavLink } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MaterialIcon } from '../common/MaterialIcon'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { NAV_ITEMS } from '../../app/routes'
import { useMediaQuery } from '../../ui/useMediaQuery'
import { useModalDialog } from '../../ui/useModalDialog'
import { http } from '../../lib/http'
import { cx } from '../../ui'

export function useBackendHealth() {
  return useQuery({ queryKey: ['health'], queryFn: () => http('/health/ready'), refetchInterval: 30_000, retry: false })
}

function UserBlock() {
  const { user, logout } = useAuth()
  const health = useBackendHealth()
  const name = user?.full_name || user?.name || user?.email?.split('@')[0] || 'Người dùng'
  const status = health.isSuccess ? ['bg-emerald-600', 'Máy chủ hoạt động'] : health.isError ? (health.error?.status === 0 ? ['bg-red-600', 'Mất kết nối máy chủ'] : ['bg-amber-500', 'Máy chủ chưa sẵn sàng']) : ['bg-slate-300', 'Đang kiểm tra máy chủ']
  return (
    <div className="border-t border-slate-200 pt-3">
      <p className="mb-3 flex items-center gap-2 px-2 text-xs text-slate-500">
        <span className={cx('h-2 w-2 rounded-full', status[0])} aria-hidden="true" />
        {status[1]}
      </p>
      <div className="flex items-center gap-2.5 px-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-700" aria-hidden="true">
          {name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-900" title={user?.email}>{name}</p>
          <p className="text-xs text-slate-500">{user?.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}</p>
        </div>
        <button type="button" onClick={logout} aria-label="Đăng xuất" title="Đăng xuất" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 max-md:h-11 max-md:w-11">
          <MaterialIcon name="logout" className="text-[16px]" />
        </button>
      </div>
    </div>
  )
}

/** Sidebar: fixed on md+, a modal drawer opened from the top bar below that. */
export function SideNavBar({ open = false, onClose }) {
  const desktop = useMediaQuery('(min-width: 768px)')
  const dialogRef = useModalDialog(open && !desktop)

  const content = (
    <aside id="primary-navigation" className="flex h-full w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-3 py-4">
      <div className="mb-5 flex items-center justify-between gap-2 px-2">
        <span className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-white" aria-hidden="true">
            <MaterialIcon name="plate" className="text-[16px]" />
          </span>
          Vehicle Tracking
        </span>
        {!desktop && (
          <button type="button" onClick={onClose} aria-label="Đóng menu" className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100">
            <MaterialIcon name="close" className="text-[20px]" />
          </button>
        )}
      </div>
      <nav className="flex flex-1 flex-col gap-0.5" aria-label="Điều hướng chính">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className={({ isActive }) =>
              cx(
                'flex h-9 items-center gap-2.5 rounded-md px-2.5 text-base transition-colors max-md:h-11',
                isActive ? 'bg-blue-50 font-medium text-blue-700' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
              )
            }
          >
            <MaterialIcon name={item.icon} className="text-[20px]" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <UserBlock />
    </aside>
  )

  if (desktop) return content
  if (!open) return null
  return (
    <dialog
      ref={dialogRef}
      aria-label="Menu điều hướng"
      className="nav-dialog"
      onCancel={(event) => { event.preventDefault(); onClose?.() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose?.() }}
    >
      {content}
    </dialog>
  )
}

export default SideNavBar

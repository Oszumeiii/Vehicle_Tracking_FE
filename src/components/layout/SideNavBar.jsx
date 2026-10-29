import { useMediaQuery } from '../../ui/useMediaQuery'
import { useModalDialog } from '../../ui/useModalDialog'
import React from 'react'
import { Link, NavLink } from 'react-router-dom'
import { MaterialIcon } from '../common/MaterialIcon'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { NAV_ITEMS } from '../../app/routes'

/**
 * Sidebar of the app shell. Fixed on md+; below md it is a drawer opened from the top bar.
 */
export function SideNavBar({ open = false, onClose }) {
  const { user, logout } = useAuth()
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || user?.role === 'admin')

  const desktop = useMediaQuery('(min-width: 768px)')
  const dialogRef = useModalDialog(open && !desktop)
  const content = (
      <aside
        id="primary-navigation"
        className="w-64 h-full shrink-0 flex flex-col justify-between p-3.5 bg-white border-r border-slate-200 overflow-y-auto"
      >
        <div className="flex flex-col gap-3">
          {!desktop && <button type="button" onClick={onClose} className="self-end min-h-11 px-3 text-sm">Đóng menu</button>}
          <div className="flex items-center gap-2.5 px-1 py-1">
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center border border-blue-100 text-[#2563eb]">
              <MaterialIcon name="fingerprint" className="text-[20px]" />
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="font-headline-sm text-headline-sm font-semibold text-[#2563eb] truncate">Nhóm Đồ Án PBL6</span>
              <span className="font-label-sm text-label-sm text-secondary truncate">Vehicle Tracking ALPR</span>
            </div>
          </div>

          <Link
            to="/search"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-1.5 py-2 bg-blue-50 hover:bg-blue-100 text-[#2563eb] border border-blue-200 rounded-lg font-label-md text-label-md font-semibold transition-colors"
          >
            <MaterialIcon name="add_circle" className="text-[16px]" />
            <span>Mở tra cứu video</span>
          </Link>

          <nav className="flex flex-col gap-1 mt-1" aria-label="Điều hướng chính">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-2.5 px-3 py-2 rounded-lg transition-colors text-sm border-l-4 ${
                    isActive
                      ? 'bg-blue-50 text-[#2563eb] border-l-4 border-[#2563eb] rounded-r-lg font-semibold'
                      : 'border-transparent text-secondary hover:bg-slate-50 hover:text-on-surface'
                  }`
                }
              >
                <MaterialIcon name={item.icon} className="text-[20px]" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-2 text-slate-500 hover:text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors font-label-md text-label-md text-left border-t border-slate-200 pt-3 cursor-pointer"
        >
          <MaterialIcon name="logout" className="text-base" />
          <span>Đăng xuất</span>
        </button>
      </aside>
  )
  if (desktop) return content
  if (!open) return null
  return <dialog ref={dialogRef} aria-label="Menu điều hướng" className="nav-dialog p-0 border-0" onCancel={(event) => { event.preventDefault(); onClose?.() }}>{content}</dialog>
}

export default SideNavBar

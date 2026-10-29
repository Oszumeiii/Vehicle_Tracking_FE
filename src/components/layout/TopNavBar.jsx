import React from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MaterialIcon } from '../common/MaterialIcon'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { http } from '../../lib/http'

function BackendStatus() {
  const { isSuccess, isError } = useQuery({
    queryKey: ['health'],
    queryFn: () => http('/health/ready'),
    refetchInterval: 30_000,
    retry: false,
  })
  const label = isSuccess ? 'Backend sẵn sàng' : isError ? 'Mất kết nối backend' : 'Đang kiểm tra backend'
  const color = isSuccess ? 'bg-emerald-500' : isError ? 'bg-red-500' : 'bg-amber-400'
  return (
    <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-secondary" title={label}>
      <span className={`w-2 h-2 rounded-full ${color}`} />
      <span className="hidden lg:inline">{label}</span>
    </span>
  )
}

/**
 * Top bar of the app shell: brand, backend status and the signed-in user.
 */
export function TopNavBar({ onToggleMenu, menuOpen }) {
  const { user, logout } = useAuth()

  const displayName = user?.full_name || user?.name || user?.email?.split('@')[0] || 'Người dùng'
  const displayRole = user?.role === 'admin' ? 'Quản trị viên' : 'Thành viên'

  return (
    <header className="flex justify-between items-center w-full px-4 md:px-5 h-14 bg-white border-b border-slate-200 fixed top-0 z-40 select-none">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onToggleMenu}
          aria-label="Mở menu điều hướng" aria-expanded={menuOpen} aria-controls="primary-navigation"
          className="md:hidden min-w-11 min-h-11 p-1.5 rounded-lg text-secondary hover:bg-slate-100 cursor-pointer"
        >
          <MaterialIcon name="menu" className="text-[22px]" />
        </button>
        <Link to="/search" className="flex items-center gap-2 min-w-0" aria-label="Vehicle Tracking ALPR — Tra cứu video">
          <MaterialIcon name="policy" className="text-primary text-[22px]" />
          <span className="hidden sm:inline font-headline-md text-headline-md font-bold tracking-tight text-on-surface uppercase">
            Vehicle Tracking ALPR
          </span>
          <span className="sm:hidden text-sm font-bold tracking-tight">Vehicle Tracking</span>
        </Link>
      </div>

      <div className="flex items-center gap-2 md:gap-4 shrink-0">
        <BackendStatus />
        <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3">
          <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 font-bold text-sm">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span title={displayName} className="max-w-40 truncate font-label-sm text-label-sm font-semibold text-on-surface leading-none">{displayName}</span>
            <span className="font-mono text-[11px] text-secondary">{displayRole}</span>
          </div>
          <button
            type="button"
            onClick={logout}
            aria-label="Đăng xuất"
            title="Đăng xuất"
            className="hidden sm:inline-flex min-w-11 min-h-11 items-center justify-center p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <MaterialIcon name="logout" className="text-[20px]" />
          </button>
        </div>
      </div>
    </header>
  )
}

export default TopNavBar

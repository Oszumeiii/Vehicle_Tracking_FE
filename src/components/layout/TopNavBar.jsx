import React from 'react'
import { MaterialIcon } from '../common/MaterialIcon'
import { useAuth } from '../../features/auth/hooks/useAuth'

/**
 * Top Navigation Bar - Shared Enterprise Component
 */
export function TopNavBar({ activeTab = 'dashboard', onTabChange }) {
  const { user, logout } = useAuth()

  const displayName = user?.full_name || user?.name || user?.email?.split('@')[0] || 'Người dùng'
  const displayRole = user?.role === 'admin' ? 'Quản trị viên' : 'Thành viên'

  return (
    <header className="flex justify-between items-center w-full px-5 h-14 bg-white border-b border-slate-200 fixed top-0 z-50 shrink-0 select-none">
      {/* Brand, Global Search & Navigation Links */}
      <div className="flex items-center gap-6">
        <div
          className="flex items-center gap-2 cursor-pointer"
          onClick={() => onTabChange && onTabChange('dashboard')}
        >
          <MaterialIcon name="policy" className="text-primary text-[22px]" />
          <span className="font-headline-md text-headline-md font-bold tracking-tight text-on-surface uppercase">
            Vehicle Tracking ALPR
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-5 ml-4">
          <button
            type="button"
            onClick={() => onTabChange && onTabChange('dashboard')}
            className={`pb-1 font-label-md text-label-md transition-colors cursor-pointer ${
              activeTab === 'dashboard'
                ? 'border-b-2 border-primary text-primary font-semibold'
                : 'text-secondary hover:text-on-surface'
            }`}
          >
            Bàn làm việc
          </button>

          <button
            type="button"
            onClick={() => onTabChange && onTabChange('vehicles')}
            className={`pb-1 font-label-md text-label-md transition-colors cursor-pointer ${
              activeTab === 'vehicles'
                ? 'border-b-2 border-primary text-primary font-semibold'
                : 'text-secondary hover:text-on-surface'
            }`}
          >
            Danh sách phương tiện
          </button>

          <button
            type="button"
            onClick={() => onTabChange && onTabChange('reports')}
            className={`pb-1 font-label-md text-label-md transition-colors cursor-pointer ${
              activeTab === 'reports'
                ? 'border-b-2 border-primary text-primary font-semibold'
                : 'text-secondary hover:text-on-surface'
            }`}
          >
            Lịch sử &amp; Báo cáo
          </button>

          <button
            type="button"
            onClick={() => onTabChange && onTabChange('settings')}
            className={`pb-1 font-label-md text-label-md transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'border-b-2 border-primary text-primary font-semibold'
                : 'text-secondary hover:text-on-surface'
            }`}
          >
            Cài đặt hệ thống
          </button>
        </nav>
      </div>

      {/* Actions & Member Profile */}
      <div className="flex items-center gap-3">
        <select aria-label="Điều hướng" className="max-w-32 border rounded px-2 py-1 text-sm" value={activeTab} onChange={(event) => onTabChange?.(event.target.value)}>
          <option value="dashboard">Bàn làm việc</option>
          <option value="live">Camera live</option>
          <option value="labeling">Gán nhãn</option>
          <option value="vehicles">Phương tiện</option>
          <option value="reports">Báo cáo</option>
          <option value="settings">Cài đặt</option>
        </select>
        {/* Member Profile Section */}
        <div
          onClick={logout}
          title="Nhấp để đăng xuất khỏi hệ thống"
          className="flex items-center gap-2.5 border-l border-slate-200 pl-2.5 cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center overflow-hidden shrink-0 font-bold text-sm">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span className="font-label-sm text-label-sm font-semibold text-on-surface leading-none group-hover:text-primary transition-colors">
              {displayName}
            </span>
            <span className="font-mono text-[11px] text-secondary">
              {displayRole} • Đăng xuất
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}

export default TopNavBar

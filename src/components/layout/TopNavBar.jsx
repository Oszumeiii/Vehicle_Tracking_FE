import React from 'react'
import { MaterialIcon } from '../common/MaterialIcon'
import { useAuth } from '../../features/auth/hooks/useAuth'

/**
 * Top Navigation Bar - Shared Enterprise Component
 */
export function TopNavBar({ activeTab = 'settings', onTabChange }) {
  const { user, logout } = useAuth()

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
            VAIS-Forensic ALPR
          </span>
        </div>

        {/* Search Input on Left */}
        <div className="relative w-64 hidden lg:block">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-secondary pointer-events-none flex items-center">
            <MaterialIcon name="search" className="text-[16px]" />
          </span>
          <input
            type="text"
            placeholder="Tìm biển số, hồ sơ hoặc IP..."
            className="w-full pl-8 pr-3 py-1.5 bg-[#f8fafc] border border-slate-200 rounded-lg font-mono text-code-sm text-on-surface placeholder:text-secondary focus:outline-none focus:border-blue-600 focus:bg-white transition-colors"
          />
        </div>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-5 ml-2">
          <button
            type="button"
            onClick={() => onTabChange && onTabChange('dashboard')}
            className={`pb-1 font-label-md text-label-md transition-colors ${
              activeTab === 'dashboard'
                ? 'border-b-2 border-primary text-primary font-semibold'
                : 'text-secondary hover:text-on-surface'
            }`}
          >
            Bàn làm việc
          </button>

          <button
            type="button"
            onClick={() => onTabChange && onTabChange('reports')}
            className={`pb-1 font-label-md text-label-md transition-colors ${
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
            className={`pb-1 font-label-md text-label-md transition-colors ${
              activeTab === 'settings'
                ? 'border-b-2 border-primary text-primary font-semibold'
                : 'text-secondary hover:text-on-surface'
            }`}
          >
            Cài đặt hệ thống
          </button>
        </nav>
      </div>

      {/* Actions & Officer Profile */}
      <div className="flex items-center gap-3">
        {/* Secondary Actions */}
        <button
          type="button"
          onClick={() => alert('Đang đồng bộ dữ liệu thời gian thực từ 24 trạm giám sát...')}
          className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-on-surface hover:bg-slate-50 transition-colors duration-150 rounded-lg font-label-md text-label-md active:scale-95"
        >
          <MaterialIcon name="sync" className="text-[16px] text-secondary" />
          <span>Đồng bộ dữ liệu</span>
        </button>

        <button
          type="button"
          onClick={() => alert('Đang xuất hồ sơ kỹ thuật số bảo mật C09...')}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2563eb] text-white hover:bg-blue-700 transition-colors rounded-lg font-label-md text-label-md active:scale-95 shadow-sm"
        >
          <MaterialIcon name="file_download" className="text-[16px]" />
          <span>Xuất hồ sơ</span>
        </button>

        {/* Icon Action Buttons */}
        <div className="flex items-center gap-1 border-l border-slate-200 pl-2 text-secondary">
          <button
            type="button"
            className="p-1.5 hover:bg-slate-100 transition-colors rounded-lg text-secondary active:scale-95"
            title="Thông báo"
          >
            <MaterialIcon name="notifications" className="text-[20px]" />
          </button>
          <button
            type="button"
            className="p-1.5 hover:bg-slate-100 transition-colors rounded-lg text-secondary active:scale-95"
            title="Bảo mật hồ sơ FIPS-140-2"
          >
            <MaterialIcon name="security" className="text-[20px]" />
          </button>
          <button
            type="button"
            className="p-1.5 hover:bg-slate-100 transition-colors rounded-lg text-secondary active:scale-95"
            title="Trợ giúp nghiệp vụ"
          >
            <MaterialIcon name="help" className="text-[20px]" />
          </button>
        </div>

        {/* Officer Profile Section */}
        <div
          onClick={logout}
          title="Nhấp để đăng xuất"
          className="flex items-center gap-2.5 border-l border-slate-200 pl-2.5 cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDlDuSt1OHE8cdgs1fprcUInq1lSdA5NSLnrpQNdcHF6pJiJuk3i4qDhNZFAQ6fvJmKHB3DMn1cqBhFwY3lwmbg75MGtgNgeJWi7VbS5ahNED8RxeCpgGFOxAfG53T0k8LQTlMRhh4M9wjAQrwt5RVi6mTfI5c6m_NOrHmlWcuvO3fKXK9-NQmOnQyEoLuN4Vt-dgUZuwysH2fHrHI1JX8L6z7auo87eLyPcRRCtKxNA_rdCM-hl-Y6Mg"
              alt="Huy hiệu điều tra viên và ảnh đại diện cán bộ"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = 'none'
              }}
            />
          </div>
          <div className="hidden 2xl:flex flex-col text-left">
            <span className="font-label-sm text-label-sm font-semibold text-on-surface leading-none group-hover:text-primary transition-colors">
              {user?.name || 'ĐTV. Nguyễn Văn Hùng'}
            </span>
            <span className="font-mono text-code-sm text-secondary">
              {user?.badgeNumber ? `#${user.badgeNumber}` : 'C54 - BCA'}
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}

export default TopNavBar

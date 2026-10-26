import React from 'react'
import { MaterialIcon } from '../common/MaterialIcon'
import { useAuth } from '../../features/auth/hooks/useAuth'

/**
 * Side Navigation Bar (Forensic Rail) - Shared Enterprise Component
 */
export function SideNavBar({ activeSection = 'dashboard', onSectionChange, onOpenNewCase }) {
  const { logout } = useAuth()

  const navItems = [
    { id: 'dashboard', label: 'Bàn làm việc', icon: 'dashboard' },
    { id: 'live', label: 'Camera live', icon: 'videocam' },
    { id: 'labeling', label: 'Gán nhãn', icon: 'label' },
    { id: 'vehicles', label: 'Danh sách phương tiện', icon: 'directions_car' },
    { id: 'reports', label: 'Lịch sử & Báo cáo', icon: 'description' },
    { id: 'settings', label: 'Cài đặt hệ thống', icon: 'settings' },
  ]

  return (
    <aside className="flex flex-col justify-between h-full p-3.5 shrink-0 select-none bg-white border-r border-slate-200 w-64 hidden md:flex">
      {/* Upper Section */}
      <div className="flex flex-col gap-3">
        {/* Header Unit Authority */}
        <div className="flex items-center gap-2.5 px-1 py-1">
          <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center border border-blue-100 text-[#2563eb]">
            <MaterialIcon name="fingerprint" className="text-[20px]" />
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="font-headline-sm text-headline-sm font-semibold text-[#2563eb] truncate">
              Nhóm Đồ Án PBL6
            </span>
            <span className="font-label-sm text-label-sm text-secondary truncate">
              Vehicle Tracking ALPR
            </span>
          </div>
        </div>

        {/* Action Button */}
        <button
          type="button"
          onClick={() => {
            if (onOpenNewCase) onOpenNewCase()
            else if (onSectionChange) onSectionChange('dashboard')
          }}
          className="w-full flex items-center justify-center gap-1.5 py-2 bg-blue-50 hover:bg-blue-100 text-[#2563eb] border border-blue-200 rounded-lg font-label-md text-label-md font-semibold transition-colors active:scale-95 cursor-pointer"
        >
          <MaterialIcon name="add_circle" className="text-[16px]" />
          <span>Tải lên video mới</span>
        </button>

        {/* Rail Navigation List */}
        <nav className="flex flex-col gap-1 mt-1">
          {navItems.map((item) => {
            const isActive = activeSection === item.id || 
              (activeSection === 'evidence_log' && item.id === 'reports') ||
              (activeSection === 'target_profiles' && item.id === 'vehicles')

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSectionChange && onSectionChange(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors font-label-md text-label-md text-left cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-[#2563eb] border-l-4 border-[#2563eb] rounded-r-lg font-semibold'
                    : 'text-secondary hover:bg-slate-50 hover:text-on-surface'
                }`}
              >
                <MaterialIcon
                  name={item.icon}
                  className={isActive ? 'text-[#2563eb]' : 'text-secondary'}
                />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* Rail Footer */}
      <div className="flex flex-col gap-1 border-t border-slate-200 pt-3">
        <div className="px-3 py-2 mb-1 flex items-center justify-between bg-slate-50 rounded-lg border border-slate-200">
          <div className="flex items-center gap-2">
            <MaterialIcon name="memory" className="text-[16px] text-emerald-600" />
            <span className="font-mono text-code-sm text-on-surface font-medium">Hệ thống ALPR</span>
          </div>
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
        </div>

        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-2 text-slate-500 hover:text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors font-label-md text-label-md text-left cursor-pointer"
        >
          <MaterialIcon name="logout" className="text-base" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  )
}

export default SideNavBar

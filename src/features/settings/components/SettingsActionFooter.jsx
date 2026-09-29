import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { useAuth } from '../../auth/hooks/useAuth'

/**
 * Khối 4: Cụm nút hành động dưới cùng
 */
export function SettingsActionFooter({
  onResetDefaults,
  onSaveSettings,
  isSaving,
}) {
  const { logout } = useAuth()

  return (
    <div className="pt-2 pb-10 flex flex-col sm:flex-row items-center justify-between gap-4 select-none">
      {/* Nút Đăng xuất & Khôi phục mặc định */}
      <div className="flex items-center gap-2 w-full sm:w-auto">
        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 rounded-lg font-label-md text-label-md font-medium transition-colors active:scale-95 shadow-xs flex-1 sm:flex-initial"
        >
          <MaterialIcon name="restart_alt" className="text-[16px]" />
          <span>Khôi phục mặc định</span>
        </button>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-red-200 bg-white hover:bg-red-50 text-red-600 rounded-lg font-label-md text-label-md font-medium transition-colors active:scale-95 shadow-xs flex-1 sm:flex-initial"
        >
          <MaterialIcon name="logout" className="text-[16px]" />
          <span>Đăng xuất</span>
        </button>
      </div>

      {/* Nút Lưu cài đặt nổi bật */}
      <button
        type="button"
        disabled={isSaving}
        onClick={onSaveSettings}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#2563eb] text-white hover:bg-blue-700 rounded-lg font-label-md text-label-md font-semibold transition-all shadow-sm active:scale-95 disabled:opacity-75"
      >
        <MaterialIcon
          name={isSaving ? 'progress_activity' : 'save'}
          className={`text-[18px] ${isSaving ? 'animate-spin' : ''}`}
        />
        <span>{isSaving ? 'Đang lưu thiết lập...' : 'Lưu cài đặt'}</span>
      </button>
    </div>
  )
}

export default SettingsActionFooter

import React, { useState } from 'react'
import { TopNavBar } from '../components/layout/TopNavBar'
import { SideNavBar } from '../components/layout/SideNavBar'
import { SearchDisplaySettingsSection } from '../features/settings/components/SearchDisplaySettingsSection'
import { StorageSettingsSection } from '../features/settings/components/StorageSettingsSection'
import { AccountSettingsSection } from '../features/settings/components/AccountSettingsSection'
import { SettingsActionFooter } from '../features/settings/components/SettingsActionFooter'
import { MaterialIcon } from '../components/common/MaterialIcon'

const SETTINGS_STORAGE_KEY = 'vais_alpr_system_settings'

function getInitialSettings() {
  try {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
  } catch {
    // Fallback to defaults
  }
  return { topK: '5', threshold: 80, autoplayNext: true }
}

/**
 * Cài đặt hệ thống - VAIS-Forensic ALPR
 */
export function SettingsPage({ onTabChange }) {
  const initial = getInitialSettings()
  const [topK, setTopK] = useState(() => initial.topK || '5')
  const [threshold, setThreshold] = useState(() => initial.threshold ?? 80)
  const [autoplayNext, setAutoplayNext] = useState(() => initial.autoplayNext ?? true)
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false)

  const handleSaveSettings = () => {
    setIsSaving(true)
    const settingsPayload = {
      topK,
      threshold,
      autoplayNext,
      updatedAt: new Date().toISOString(),
    }

    setTimeout(() => {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settingsPayload))
      setIsSaving(false)
      setSaveSuccessNotice(true)
      setTimeout(() => setSaveSuccessNotice(false), 3000)
    }, 600)
  }

  const handleResetDefaults = () => {
    setTopK('5')
    setThreshold(80)
    setAutoplayNext(true)
    localStorage.removeItem(SETTINGS_STORAGE_KEY)
    alert('Đã khôi phục các tham số cấu hình về mặc định: Top 5 đoạn rõ nhất, Ngưỡng tin cậy 80%, Tự động phát tiếp theo: BẬT.')
  }

  return (
    <div className="h-full flex flex-col font-body-md text-on-surface bg-[#f8fafc] antialiased overflow-hidden">
      {/* Top Application Bar */}
      <TopNavBar activeTab="settings" onTabChange={onTabChange} />

      {/* Main Container with Forensic Rail & Canvas */}
      <div className="pt-14 flex flex-1 h-[calc(100vh-3.5rem)] overflow-hidden">
        {/* Side Navigation Rail */}
        <SideNavBar
          activeSection="settings"
          onSectionChange={(sectionId) => {
            if (sectionId === 'dashboard' && onTabChange) {
              onTabChange('dashboard')
            } else if (sectionId === 'evidence_log' && onTabChange) {
              onTabChange('reports')
            }
          }}
          onOpenNewCase={() => alert('Khởi tạo ca điều tra mới...')}
        />

        {/* Main Minimalist Workspace Canvas */}
        <main className="flex-1 overflow-y-auto bg-[#f8fafc]">
          <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
            {/* Success Toast Banner */}
            {saveSuccessNotice && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg flex items-center justify-between text-xs font-semibold animate-fadeIn select-none">
                <div className="flex items-center gap-2">
                  <MaterialIcon name="check_circle" className="text-emerald-600 text-base" />
                  <span>Đã lưu thành công các thiết lập hệ thống vào phiên làm việc!</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSaveSuccessNotice(false)}
                  className="text-emerald-600 hover:text-emerald-800"
                >
                  <MaterialIcon name="close" className="text-sm" />
                </button>
              </div>
            )}

            {/* Tiêu Đề Trang */}
            <div className="border-b border-slate-200 pb-5 select-none">
              <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                <span>Hệ thống giám sát phương tiện</span>
                <MaterialIcon name="chevron_right" className="text-[13px]" />
                <span className="text-slate-600 font-medium">Cài đặt hệ thống</span>
              </div>
              <h1 className="font-headline-xl text-headline-xl text-slate-900 font-bold tracking-tight">
                Cài đặt hệ thống
              </h1>
              <p className="font-body-md text-body-md text-slate-500 mt-1">
                Quản lý tùy chọn tìm kiếm và thông tin cá nhân
              </p>
            </div>

            {/* Khối 1: Tùy Chọn Tìm Kiếm & Hiển Thị */}
            <SearchDisplaySettingsSection
              topK={topK}
              onTopKChange={setTopK}
              threshold={threshold}
              onThresholdChange={setThreshold}
              autoplayNext={autoplayNext}
              onAutoplayChange={setAutoplayNext}
            />

            {/* Khối 2: Quản Lý Dữ Liệu & Bộ Nhớ */}
            <StorageSettingsSection
              usedGB={1.2}
              totalGB={16}
              onClearCache={() => {}}
            />

            {/* Khối 3: Thông Tin Tài Khoản */}
            <AccountSettingsSection
              onPasswordChange={() =>
                alert('Yêu cầu đổi mật khẩu FIPS-140-2: Vui lòng nhập mật khẩu hiện tại và mã khóa bảo mật SmartCard PKI.')
              }
            />

            {/* Khối 4: Cụm Nút Hành Động Dưới Cùng */}
            <SettingsActionFooter
              onResetDefaults={handleResetDefaults}
              onSaveSettings={handleSaveSettings}
              isSaving={isSaving}
            />
          </div>
        </main>
      </div>
    </div>
  )
}

export default SettingsPage

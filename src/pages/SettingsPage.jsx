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
  return { topK: '5', autoplayNext: true }
}

/**
 * Cài đặt hệ thống - VAIS-Forensic ALPR
 */
export function SettingsPage({ onTabChange }) {
  const initial = getInitialSettings()
  const [topK, setTopK] = useState(() => initial.topK || '5')
  const [autoplayNext, setAutoplayNext] = useState(() => initial.autoplayNext ?? true)
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false)

  const handleSaveSettings = () => {
    setIsSaving(true)
    const settingsPayload = {
      topK,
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
    setAutoplayNext(true)
    localStorage.removeItem(SETTINGS_STORAGE_KEY)
    alert('Đã khôi phục các tham số cấu hình về mặc định: Top 5 đoạn rõ nhất, Tự động phát tiếp theo: BẬT.')
  }

  return (
    <div className="h-full flex flex-col font-body-md text-on-surface bg-[#f8fafc] antialiased overflow-hidden">
      <TopNavBar activeTab="settings" onTabChange={onTabChange} />

      <div className="pt-14 flex flex-1 h-[calc(100vh-3.5rem)] overflow-hidden">
        <SideNavBar
          activeSection="settings"
          onSectionChange={onTabChange}
          onOpenNewCase={() => onTabChange && onTabChange('dashboard')}
        />

        <main className="flex-1 overflow-y-auto bg-[#f8fafc]">
          <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
            {saveSuccessNotice && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg flex items-center justify-between text-xs font-semibold animate-fadeIn select-none">
                <div className="flex items-center gap-2">
                  <MaterialIcon name="check_circle" className="text-emerald-600 text-base" />
                  <span>Đã lưu thành công các thiết lập hệ thống!</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSaveSuccessNotice(false)}
                  className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
                >
                  <MaterialIcon name="close" className="text-sm" />
                </button>
              </div>
            )}

            <div className="flex items-center justify-between pb-4 border-b border-slate-200 select-none">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Cấu Hình &amp; Thiết Lập Hệ Thống</h1>
                <p className="text-sm text-slate-500 mt-1">
                  Quản lý tham số thuật toán ALPR, lưu trữ đám mây và phân quyền tài khoản
                </p>
              </div>
              <span className="font-mono text-xs bg-slate-200/70 text-slate-700 px-2.5 py-1 rounded-md font-semibold">
                Bản dựng 2026.10
              </span>
            </div>

            <SearchDisplaySettingsSection
              topK={topK}
              onTopKChange={setTopK}
              autoplayNext={autoplayNext}
              onAutoplayNextChange={setAutoplayNext}
            />

            <StorageSettingsSection />

            <AccountSettingsSection />

            <SettingsActionFooter
              isSaving={isSaving}
              onSave={handleSaveSettings}
              onReset={handleResetDefaults}
            />
          </div>
        </main>
      </div>
    </div>
  )
}

export default SettingsPage

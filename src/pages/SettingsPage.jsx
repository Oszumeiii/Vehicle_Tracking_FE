import React, { useState } from 'react'
import { SearchDisplaySettingsSection } from '../features/settings/components/SearchDisplaySettingsSection'
import { StorageSettingsSection } from '../features/settings/components/StorageSettingsSection'
import { AccountSettingsSection } from '../features/settings/components/AccountSettingsSection'
import { SettingsActionFooter } from '../features/settings/components/SettingsActionFooter'
import { AuditLogSection } from '../features/settings/components/AuditLogSection'
import { useAuth } from '../features/auth/hooks/useAuth'
import { MaterialIcon } from '../components/common/MaterialIcon'

import { readDisplaySettings, SETTINGS_STORAGE_KEY } from '../lib/displaySettings'
import { useToast } from '../ui'

/**
 * Cài đặt hệ thống - VAIS-Forensic ALPR
 */
export function SettingsPage() {
  const [initial] = useState(readDisplaySettings)
  const toast = useToast()
  const { user } = useAuth()
  const [topK, setTopK] = useState(() => initial.topK || '5')
  const [autoplayNext, setAutoplayNext] = useState(() => initial.autoplayNext ?? true)
  const isSaving = false
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false)

  const handleSaveSettings = () => {
    const settingsPayload = {
      topK,
      autoplayNext,
      updatedAt: new Date().toISOString(),
    }

    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settingsPayload))
      setSaveSuccessNotice(true)
    } catch {
      toast.error('Không lưu được thiết lập trong trình duyệt. Vui lòng kiểm tra quyền lưu trữ.')
    }
  }

  const handleResetDefaults = () => {
    try {
      localStorage.removeItem(SETTINGS_STORAGE_KEY)
      setTopK('5')
      setAutoplayNext(true)
      setSaveSuccessNotice(false)
      toast.success('Đã khôi phục thiết lập mặc định trên trình duyệt này.')
    } catch { toast.error('Không khôi phục được thiết lập. Vui lòng kiểm tra quyền lưu trữ.') }
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[#f8fafc] font-body-md text-on-surface">
          <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
            {saveSuccessNotice && (
              <div role="status" className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg flex items-center justify-between text-sm font-semibold animate-fadeIn">
                <div className="flex items-center gap-2">
                  <MaterialIcon name="check_circle" className="text-emerald-600 text-base" />
                  <span>Đã lưu thiết lập trên trình duyệt này. Áp dụng khi mở trang tra cứu.</span>
                </div>
                <button
                  type="button"
                  aria-label="Đóng thông báo đã lưu"
                  onClick={() => setSaveSuccessNotice(false)}
                  className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
                >
                  <MaterialIcon name="close" className="text-sm" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Cài đặt hệ thống</h1>
                <p className="text-sm text-slate-500 mt-1">
                  Tùy chọn hiển thị trên trình duyệt này và thông tin tài khoản
                </p>
              </div>
              <span className="font-mono text-xs bg-slate-200/70 text-slate-700 px-2.5 py-1 rounded-md font-semibold">
                Bản dựng 2026.10
              </span>
            </div>

            <SearchDisplaySettingsSection
              topK={topK}
              onTopKChange={(value) => { setTopK(value); setSaveSuccessNotice(false) }}
              autoplayNext={autoplayNext}
              onAutoplayNextChange={(value) => { setAutoplayNext(value); setSaveSuccessNotice(false) }}
            />

            <StorageSettingsSection />

            <AccountSettingsSection />

            <SettingsActionFooter
              isSaving={isSaving}
              onSaveSettings={handleSaveSettings}
              onResetDefaults={handleResetDefaults}
            />

            {user?.role === 'admin' && <AuditLogSection />}
          </div>
    </div>
  )
}

export default SettingsPage

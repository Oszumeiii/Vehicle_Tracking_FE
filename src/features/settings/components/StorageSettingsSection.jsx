import React, { useState } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Khối 2: Quản lý dữ liệu & Bộ nhớ (Cache & Disk Management)
 */
export function StorageSettingsSection({
  usedGB = 1.2,
  totalGB = 16,
  onClearCache,
}) {
  const [currentUsed, setCurrentUsed] = useState(usedGB)
  const [isClearing, setIsClearing] = useState(false)

  const usedPercent = Math.min(100, Math.max(0, (currentUsed / totalGB) * 100))

  const handleClear = () => {
    setIsClearing(true)
    setTimeout(() => {
      setCurrentUsed(0.1)
      setIsClearing(false)
      if (onClearCache) onClearCache()
      alert('Đã dọn dẹp toàn bộ bộ nhớ tạm (Cache) video. Dung lượng giải phóng: 1.1 GB.')
    }, 700)
  }

  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden select-none">
      {/* Section Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563eb] flex items-center justify-center">
          <MaterialIcon name="storage" className="text-[18px]" />
        </div>
        <div>
          <h2 className="font-headline-sm text-headline-sm font-semibold text-slate-900">
            Quản lý dữ liệu &amp; Bộ nhớ
          </h2>
          <p className="font-body-sm text-body-sm text-slate-500">
            Giám sát bộ nhớ lưu trữ đệm video và giải phóng dung lượng phần cứng
          </p>
        </div>
      </div>

      <div className="p-6">
        <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <span className="font-label-md text-label-md font-semibold text-slate-800">
                Bộ nhớ tạm video (Cache)
              </span>
              <p className="font-body-sm text-body-sm text-slate-500">
                Đã dùng:{' '}
                <span className="font-semibold text-slate-800 font-mono text-code-tabular">
                  {currentUsed.toFixed(1)} GB
                </span>{' '}
                / {totalGB} GB khả dụng
              </p>
            </div>

            {/* Nút Xóa dữ liệu tạm */}
            <button
              type="button"
              disabled={isClearing}
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:border-red-300 hover:text-red-600 text-slate-700 rounded-lg font-label-md text-label-md transition-colors active:scale-95 shadow-xs self-start sm:self-auto disabled:opacity-50"
            >
              <MaterialIcon
                name={isClearing ? 'progress_activity' : 'cleaning_services'}
                className={`text-[16px] ${isClearing ? 'animate-spin' : ''}`}
              />
              <span>{isClearing ? 'Đang dọn...' : 'Xóa dữ liệu tạm'}</span>
            </button>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden flex">
            <div
              className="h-full bg-[#2563eb] rounded-full transition-all duration-500"
              style={{ width: `${usedPercent}%` }}
            />
          </div>

          <div className="flex justify-between font-mono text-code-sm text-slate-400 mt-2">
            <span>0 GB</span>
            <span className="text-emerald-600 font-medium">
              {currentUsed <= 1.6 ? 'Trạng thái tối ưu (Dưới 10%)' : 'Đang hoạt động'}
            </span>
            <span>{totalGB} GB</span>
          </div>
        </div>
      </div>
    </section>
  )
}

export default StorageSettingsSection

import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Khối 1: Tùy chọn tìm kiếm & Hiển thị (Thiết lập mặc định)
 */
export function SearchDisplaySettingsSection({
  topK = '5',
  onTopKChange,
  threshold = 80,
  onThresholdChange,
  autoplayNext = true,
  onAutoplayChange,
}) {
  const topKOptions = [
    { value: '3', label: 'Top 3' },
    { value: '5', label: 'Top 5 (Đang chọn)' },
    { value: '10', label: 'Top 10' },
  ]

  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden select-none">
      {/* Section Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563eb] flex items-center justify-center">
          <MaterialIcon name="manage_search" className="text-[18px]" />
        </div>
        <div>
          <h2 className="font-headline-sm text-headline-sm font-semibold text-slate-900">
            Tùy chọn tìm kiếm &amp; Hiển thị
          </h2>
          <p className="font-body-sm text-body-sm text-slate-500">
            Thiết lập mặc định cho thuật toán trích xuất và hiển thị kết quả phân tích
          </p>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Số lượng đoạn video hiển thị mặc định (Top K) */}
        <div>
          <label className="block font-label-md text-label-md font-medium text-slate-900 mb-1">
            Số lượng đoạn video hiển thị mặc định (Top K)
          </label>
          <p className="font-body-sm text-body-sm text-slate-500 mb-3">
            Giới hạn số lượng phân đoạn xuất hiện rõ nét nhất được ưu tiên trích xuất vào bảng tổng hợp.
          </p>
          <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
            {topKOptions.map((opt) => {
              const isSelected = String(topK) === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onTopKChange(opt.value)}
                  className={`px-4 py-1.5 font-label-md text-label-md rounded-md transition-all ${
                    isSelected
                      ? 'font-semibold bg-white text-[#2563eb] shadow-xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isSelected ? `${opt.label.split(' ')[0]} ${opt.label.split(' ')[1]} (Đang chọn)` : opt.label.replace(' (Đang chọn)', '')}
                </button>
              )
            })}
          </div>
        </div>

        {/* Ngưỡng độ chính xác tối thiểu (Confidence Threshold) */}
        <div className="pt-5 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <label
              className="font-label-md text-label-md font-medium text-slate-900"
              htmlFor="threshold-slider"
            >
              Ngưỡng độ chính xác tối thiểu (Confidence Threshold)
            </label>

            {/* Badge hiển thị số */}
            <div className="flex items-center gap-0.5 px-2.5 py-0.5 bg-blue-50 border border-blue-200 rounded text-[#2563eb] font-mono text-code-tabular font-bold text-xs">
              <span id="threshold-val">{threshold}</span>%
            </div>
          </div>

          <div className="py-1">
            <input
              id="threshold-slider"
              type="range"
              min="50"
              max="100"
              value={threshold}
              onChange={(e) => onThresholdChange(Number(e.target.value))}
              className="w-full bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer accent-[#2563eb]"
            />
            <div className="flex justify-between font-mono text-code-sm text-slate-400 mt-1.5">
              <span>50% (Độ nhạy cao)</span>
              <span className="text-[#2563eb] font-medium">80% (Khuyến nghị chuẩn)</span>
              <span>100% (Tuyệt đối)</span>
            </div>
          </div>

          <p className="font-body-sm text-body-sm text-slate-500 mt-2">
            Hệ thống chỉ hiển thị các đoạn video có độ khớp biển số cao hơn mức này.
          </p>
        </div>

        {/* Tự động phát video tiếp theo */}
        <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <label
              className="font-label-md text-label-md font-medium text-slate-900 cursor-pointer"
              htmlFor="autoplay-switch"
            >
              Tự động phát đoạn video tiếp theo trong danh sách kết quả
            </label>
            <p className="font-body-sm text-body-sm text-slate-500">
              Sau khi phát hết đoạn khớp cao nhất, khung nhìn sẽ tự chuyển sang kết quả liên quan kế tiếp.
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0" htmlFor="autoplay-switch">
            <input
              id="autoplay-switch"
              type="checkbox"
              checked={autoplayNext}
              onChange={(e) => onAutoplayChange(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2563eb]" />
          </label>
        </div>
      </div>
    </section>
  )
}

export default SearchDisplaySettingsSection

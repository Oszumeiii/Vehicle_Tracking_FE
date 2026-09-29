import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Tactical Query Control Bar
 * Sub-header for license plate search query, video source, and Top-K execution
 */
export function TacticalQueryBar({
  targetPlate,
  onTargetPlateChange,
  videoSource,
  topKOption,
  onTopKChange,
  onStartTracking,
  isScanning,
}) {
  return (
    <div className="w-full bg-surface-container-lowest border-b border-outline-variant px-space-lg py-2 flex flex-wrap items-center justify-between gap-space-md shrink-0 shadow-sm z-40 select-none">
      <div className="flex flex-wrap items-center gap-space-md flex-1">
        {/* Target License Plate Input */}
        <div className="flex items-center bg-white border-2 border-primary rounded-lg px-space-sm h-10 shadow-sm focus-within:ring-2 focus-within:ring-primary-fixed">
          <MaterialIcon name="search" className="text-primary mr-2 text-[20px]" />
          <div className="flex flex-col">
            <span className="font-label-sm text-[9px] uppercase tracking-wider text-secondary leading-none">
              Biển số tìm kiếm
            </span>
            <input
              type="text"
              value={targetPlate}
              onChange={(e) => onTargetPlateChange(e.target.value.toUpperCase())}
              placeholder="Nhập biển số (ví dụ: 43A-123.45)..."
              className="font-mono text-code-tabular text-headline-sm font-bold text-on-surface uppercase tracking-wider border-none p-0 focus:ring-0 w-36 bg-transparent outline-none"
            />
          </div>
          <span className="bg-surface-container-high text-primary font-mono text-[10px] px-1.5 py-0.5 rounded font-semibold ml-2">
            VIETNAM
          </span>
        </div>

        {/* Source Video File Indicator / Selector */}
        <div className="flex items-center bg-surface-container-low border border-outline-variant rounded-lg px-space-md h-10 gap-space-sm">
          <MaterialIcon name="video_file" className="text-secondary text-[20px]" />
          <div className="flex flex-col">
            <span className="font-label-sm text-[9px] text-secondary leading-none">
              Nguồn giám sát trích xuất
            </span>
            <span
              className="font-mono text-code-sm font-semibold text-on-surface truncate max-w-[280px]"
              title={videoSource || 'CAM04_NguyenVanLinh_08h-09h30.mp4'}
            >
              {videoSource || 'CAM04_NguyenVanLinh_08h-09h30.mp4'}
            </span>
          </div>
          <span className="text-secondary font-mono text-[11px] bg-white border border-outline-variant px-1.5 py-0.5 rounded ml-1">
            01:30:00 · 4K 60fps
          </span>
          <button
            type="button"
            onClick={() => alert('Chọn tệp video giám sát giao thông (.mp4, .mkv, .avi)...')}
            className="text-primary hover:text-primary-container p-1 rounded hover:bg-surface-variant transition-colors ml-1"
            title="Tải video khác lên"
          >
            <MaterialIcon name="upload_file" className="text-[18px]" />
          </button>
        </div>

        {/* Top K Segment Select Dropdown */}
        <div className="flex items-center bg-white border border-outline-variant rounded-lg px-space-sm h-10 gap-space-xs">
          <MaterialIcon name="filter_list" className="text-secondary text-[18px]" />
          <div className="flex flex-col">
            <span className="font-label-sm text-[9px] text-secondary leading-none">
              Số lượng kết quả
            </span>
            <select
              value={topKOption}
              onChange={(e) => onTopKChange(e.target.value)}
              className="border-none bg-transparent font-label-md text-label-md font-semibold text-on-surface p-0 pr-6 focus:ring-0 cursor-pointer outline-none"
            >
              <option value="5">Top 5 đoạn rõ nhất</option>
              <option value="10">Top 10 đoạn rõ nhất</option>
              <option value="20">Top 20 đoạn rõ nhất</option>
              <option value="all">Tất cả lần nhận diện (&gt;60%)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Execution CTA Button */}
      <div className="flex items-center gap-space-sm">
        <button
          type="button"
          disabled={isScanning}
          onClick={onStartTracking}
          className={`px-space-lg h-10 rounded-lg font-label-md text-label-md font-semibold flex items-center gap-space-sm shadow-sm active:scale-95 transition-all text-white ${
            isScanning
              ? 'bg-blue-400 cursor-wait'
              : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
          }`}
        >
          <MaterialIcon
            name={isScanning ? 'progress_activity' : 'document_scanner'}
            className={`text-[20px] ${isScanning ? 'animate-spin' : ''}`}
          />
          <span>{isScanning ? 'Đang trích xuất ALPR...' : 'Bắt đầu truy vết'}</span>
        </button>
      </div>
    </div>
  )
}

export default TacticalQueryBar

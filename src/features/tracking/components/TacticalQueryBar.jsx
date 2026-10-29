import React, { useRef } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Tactical Query Control Bar
 * Sub-header for license plate search query, pipeline choice, video source, and Top-K execution
 */
export function TacticalQueryBar({
  targetPlate,
  onTargetPlateChange,
  videoSource,
  onVideoUpload,
  topKOption,
  onTopKChange,
  onStartTracking,
  isScanning,
  isUploading,
  pipelines = [],
  selectedPipeline,
  onPipelineChange,
  onOpenMediaLibrary,
  onOpenJobHistory,
  runningJobsCount = 0,
}) {
  const fileInputRef = useRef(null)

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (onVideoUpload) {
      onVideoUpload(file)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="w-full bg-surface-container-lowest border-b border-outline-variant px-space-lg py-2.5 flex flex-wrap items-center justify-between gap-space-md shrink-0 shadow-sm z-40 select-none">
      <div className="flex flex-wrap items-center gap-space-md flex-1">
        {/* Hidden File Input for Video Upload */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="video/mp4,video/mkv,video/avi,video/quicktime,.mp4,.avi,.mkv"
          className="hidden"
        />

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
              placeholder="Ví dụ: 43A-123.45..."
              className="font-mono text-code-tabular text-headline-sm font-bold text-on-surface uppercase tracking-wider border-none p-0 focus:ring-0 w-36 bg-transparent outline-none"
            />
          </div>
          <span className="bg-surface-container-high text-primary font-mono text-[10px] px-1.5 py-0.5 rounded font-semibold ml-2">
            VN
          </span>
        </div>

        {/* Pipeline Selection Dropdown */}
        <div className="flex items-center bg-white border border-outline-variant rounded-lg px-space-sm h-10 gap-space-xs">
          <MaterialIcon name="psychology" className="text-secondary text-[18px]" />
          <div className="flex flex-col">
            <span className="font-label-sm text-[9px] text-secondary leading-none">
              Mô hình / Pipeline
            </span>
            <select
              value={selectedPipeline || ''}
              onChange={(e) => onPipelineChange && onPipelineChange(e.target.value)}
              className="border-none bg-transparent font-label-md text-label-md font-semibold text-on-surface p-0 pr-6 focus:ring-0 cursor-pointer outline-none max-w-[210px] truncate"
            >
              {pipelines.length === 0 ? (
                <option value="pbl6-resnet34c-joint5-v1">PBL6 Joint 5-Frame OCR</option>
              ) : (
                pipelines.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.task === 'recognize'
                      ? '⚡ Nhận diện đầy đủ (Joint OCR)'
                      : '🔍 Chỉ phát hiện (Prepare/Detector)'}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Source Video File Indicator / Selector */}
        <div className="flex items-center gap-1.5">
          <div
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            className="flex items-center bg-surface-container-low border border-outline-variant rounded-lg px-space-md h-10 gap-space-sm cursor-pointer hover:bg-surface-variant transition-colors"
            title="Bấm để tải tệp video từ máy"
          >
            <MaterialIcon name="video_file" className="text-secondary text-[20px]" />
            <div className="flex flex-col">
              <span className="font-label-sm text-[9px] text-secondary leading-none">
                Nguồn giám sát
              </span>
              <span
                className={`font-mono text-code-sm font-semibold truncate max-w-[180px] ${
                  videoSource ? 'text-on-surface' : 'text-slate-400 italic'
                }`}
              >
                {videoSource || 'Chưa chọn video'}
              </span>
            </div>
            {videoSource ? (
              <span className="text-emerald-700 font-mono text-[10px] bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded font-medium">
                Đã nạp
              </span>
            ) : (
              <span className="text-slate-400 font-mono text-[10px] bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                Upload
              </span>
            )}
          </div>

          {/* Media Library Button */}
          {onOpenMediaLibrary && (
            <button
              type="button"
              onClick={onOpenMediaLibrary}
              className="h-10 px-2.5 rounded-lg border border-outline-variant bg-white text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1 text-xs font-semibold"
              title="Chọn từ thư viện video đã lưu trên máy chủ"
            >
              <MaterialIcon name="folder_open" className="text-base text-blue-600" />
              <span className="hidden sm:inline">Thư viện</span>
            </button>
          )}
        </div>

        {/* Top K Segment Select Dropdown */}
        <div className="flex items-center bg-white border border-outline-variant rounded-lg px-space-sm h-10 gap-space-xs">
          <MaterialIcon name="filter_list" className="text-secondary text-[18px]" />
          <div className="flex flex-col">
            <span className="font-label-sm text-[9px] text-secondary leading-none">
              Số lượng
            </span>
            <select
              value={topKOption}
              onChange={(e) => onTopKChange(e.target.value)}
              className="border-none bg-transparent font-label-md text-label-md font-semibold text-on-surface p-0 pr-6 focus:ring-0 cursor-pointer outline-none"
            >
              <option value="3">Top 3 đoạn</option>
              <option value="5">Top 5 đoạn</option>
              <option value="10">Top 10 đoạn</option>
              <option value="20">Top 20 đoạn</option>
              <option value="all">Tất cả xe</option>
            </select>
          </div>
        </div>
      </div>

      {/* Execution & Job Monitor Buttons */}
      <div className="flex items-center gap-2">
        {/* Open Job History Drawer */}
        {onOpenJobHistory && (
          <button
            type="button"
            onClick={onOpenJobHistory}
            className="h-10 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-label-md text-xs font-semibold flex items-center gap-1.5 transition-colors relative"
            title="Mở nhật ký tác vụ nhận diện"
          >
            <MaterialIcon name="history" className="text-base text-indigo-600" />
            <span>Tác vụ</span>
            {runningJobsCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping absolute -top-1 -right-1" />
            )}
          </button>
        )}

        <button
          type="button"
          disabled={isScanning || isUploading}
          onClick={onStartTracking}
          className={`px-space-lg h-10 rounded-lg font-label-md text-label-md font-semibold flex items-center gap-space-sm shadow-sm active:scale-95 transition-all text-white ${
            isScanning || isUploading
              ? 'bg-blue-400 cursor-wait'
              : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
          }`}
        >
          <MaterialIcon
            name={isScanning ? 'progress_activity' : 'document_scanner'}
            className={`text-[20px] ${isScanning ? 'animate-spin' : ''}`}
          />
          <span>{isScanning ? 'Đang truy vết...' : 'Bắt đầu truy vết'}</span>
        </button>
      </div>
    </div>
  )
}

export default TacticalQueryBar

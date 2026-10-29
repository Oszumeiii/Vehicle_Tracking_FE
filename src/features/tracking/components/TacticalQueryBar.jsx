import { useRef } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { Button } from '../../../ui'

/** Keep search and source actions visible, with readable labels for secondary choices. */
export function TacticalQueryBar({
  targetPlate, onTargetPlateChange, videoSource, onVideoUpload, topKOption, onTopKChange,
  onStartTracking, isScanning, isUploading, pipelines = [], selectedPipeline,
  onPipelineChange, onOpenMediaLibrary, onOpenJobHistory, runningJobsCount = 0,
}) {
  const fileInputRef = useRef(null)
  const busy = isScanning || isUploading
  const controlClass = 'w-full min-w-0 h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary'

  return (
    <form aria-label="Tra cứu video" onSubmit={(event) => { event.preventDefault(); if (!busy) onStartTracking() }} className="shrink-0 border-b border-slate-200 bg-white px-4 py-3 md:px-5">
      <input type="file" ref={fileInputRef} accept="video/mp4,video/mkv,video/avi,video/quicktime,.mp4,.avi,.mkv" className="hidden" onChange={(event) => {
        const file = event.target.files?.[0]
        if (file) onVideoUpload?.(file)
        event.target.value = ''
      }} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(180px,1fr)_minmax(200px,1.2fr)_minmax(140px,.7fr)_auto] sm:items-end">
        <label className="min-w-0 space-y-1.5 text-xs font-semibold text-secondary">
          <span className="block">Biển số cần tìm</span>
          <input name="plate" value={targetPlate} onChange={(event) => onTargetPlateChange(event.target.value.toUpperCase())} placeholder="VD: 43A-123.45" autoComplete="off" spellCheck={false} className={`${controlClass} font-mono font-semibold tracking-wide`} />
        </label>
        <label className="min-w-0 space-y-1.5 text-xs font-semibold text-secondary">
          <span className="block">Chế độ phân tích</span>
          <select value={selectedPipeline || ''} onChange={(event) => onPipelineChange?.(event.target.value)} className={controlClass}>
            {pipelines.length === 0 ? <option value="">Nhận diện biển số</option> : pipelines.map((pipeline) => (
              <option key={pipeline.id} value={pipeline.id}>{pipeline.name || (pipeline.task === 'recognize' ? 'Nhận diện đầy đủ' : 'Chỉ phát hiện phương tiện')}</option>
            ))}
          </select>
        </label>
        <label className="min-w-0 space-y-1.5 text-xs font-semibold text-secondary">
          <span className="block">Số kết quả hiển thị</span>
          <select value={topKOption} onChange={(event) => onTopKChange(event.target.value)} className={controlClass}>
            {[3, 5, 10, 20].map((count) => <option key={count} value={count}>{count} đoạn video</option>)}
            <option value="all">Tất cả xe</option>
          </select>
        </label>
        <Button type="submit" loading={busy} icon="search" className="w-full xl:w-auto">{isUploading ? 'Đang tải video…' : isScanning ? 'Đang tra cứu…' : 'Tra cứu biển số'}</Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <Button variant="secondary" size="sm" icon="upload_file" disabled={busy} onClick={() => fileInputRef.current?.click()}>Tải video</Button>
        {onOpenMediaLibrary && <Button variant="secondary" size="sm" icon="folder_open" disabled={busy} onClick={onOpenMediaLibrary}>Thư viện</Button>}
        {onOpenJobHistory && <Button variant="ghost" size="sm" icon="history" onClick={onOpenJobHistory}>Tác vụ{runningJobsCount > 0 ? ` (${runningJobsCount} đang chạy)` : ''}</Button>}
        <span className="flex basis-full items-center gap-1.5 text-xs text-secondary min-w-0 sm:basis-auto sm:flex-1 sm:justify-end" title={videoSource || undefined}>
          <MaterialIcon name={videoSource ? 'video_file' : 'info'} className="shrink-0 text-base" />
          <span className="truncate">{videoSource || 'Tìm trong dữ liệu đã lưu hoặc tải video mới.'}</span>
        </span>
      </div>
    </form>
  )
}

export default TacticalQueryBar

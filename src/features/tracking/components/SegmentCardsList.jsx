import { StatusBadge } from '../../../ui'
import { CONFIDENCE_STATUS } from '../../../lib/labels'
import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { downloadPlateImage } from '../../../services/apiClient'

/**
 * Top K Forensic Evidence Segments List (Right 35% Panel)
 */
export function SegmentCardsList({
  segments = [],
  totalExtracted = 0,
  activeSegmentId = 1,
  onSelectSegment,
  onDownloadClip,
  onEditPlate,
}) {
  return (
    <section className="tracking-results lg:w-[35%] w-full flex flex-col bg-background h-full overflow-hidden select-none">
      {/* List Header */}
      <div className="px-space-md py-space-md bg-surface-container-lowest border-b border-outline-variant flex items-center justify-between shrink-0">
        <div className="flex items-center gap-space-sm">
          <MaterialIcon name="video_library" className="text-primary text-[20px]" />
          <div>
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
              KẾT QUẢ TRUY VẾT
            </h2>
            <p className="font-label-sm text-label-sm text-secondary">
              Top K đoạn video xuất hiện rõ nhất
            </p>
          </div>
        </div>

        {/* Filter Count Badge */}
        <span className="bg-primary/10 text-primary font-mono text-code-sm font-semibold px-2.5 py-1 rounded-full border border-primary/20">
          Top {segments.length} {totalExtracted > segments.length ? `/ ${totalExtracted} xe` : 'đoạn rõ nhất'}
        </span>
      </div>

      {/* Scrollable Segment Cards Area */}
      <div className="flex-1 overflow-y-auto p-space-md space-y-space-md">
        {segments.length === 0 ? (
          <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center p-6 text-slate-400 select-none">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
              <MaterialIcon name="find_in_page" className="text-3xl" />
            </div>
            <h3 className="font-semibold text-slate-700 text-sm">Chưa có phân đoạn biển số</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
              Tải video giao thông hoặc nhập biển số xe để tìm kiếm các phân đoạn xuất hiện rõ nét nhất.
            </p>
          </div>
        ) : (
          segments.map((seg) => {
            const isActive = seg.id === activeSegmentId
            const isSuccess =
              seg.reviewStatus === 'confirmed' ||
              seg.reviewStatus === 'corrected' ||
              seg.machineStatus === 'readable'

            return (
              <div
                key={seg.id}
                onClick={() => onSelectSegment(seg)}
                className={`rounded-lg p-space-md shadow-sm relative transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white border-2 border-[#16A34A] ring-2 ring-emerald-100'
                    : 'bg-white border border-outline-variant hover:border-slate-400'
                }`}
              >
                <div className="flex items-center justify-between mb-space-sm">
                  <div className="flex items-center gap-space-xs">
                    <span
                      className={`font-label-sm text-label-sm font-bold ${
                        isActive ? 'text-[#16A34A]' : 'text-on-surface'
                      }`}
                    >
                      #{seg.id} {seg.isTop ? '(Tốt nhất)' : ''}
                    </span>

                    <span
                      className={`border font-label-sm text-[11px] font-semibold px-2 py-0.5 rounded flex items-center gap-1 ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : isSuccess
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {isActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                      )}
                      {isActive ? 'Đang chiếu' : seg.tag}
                    </span>
                  </div>

                  <span
                    className={`font-mono text-code-tabular text-body-md font-semibold px-2 py-0.5 rounded border border-outline-variant ${
                      isActive ? 'text-on-surface bg-surface-container-low' : 'text-secondary bg-surface-container-low'
                    }`}
                  >
                    {seg.timeRange}
                  </span>
                </div>

                {/* Dual Forensic Thumbnails (Full vehicle + Zoomed license plate) */}
                <div className="grid grid-cols-2 gap-space-sm mb-space-sm">
                  {/* Full context thumbnail */}
                  <div className="relative rounded overflow-hidden border border-outline-variant h-20 bg-slate-900">
                    <img
                      src={seg.fullImage}
                      alt={`Toàn cảnh đoạn #${seg.id}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none'
                      }}
                    />
                    <span className="absolute bottom-1 left-1 bg-black/75 text-white font-mono text-[9px] px-1 rounded">
                      Toàn cảnh
                    </span>
                  </div>

                  {/* Zoomed Plate Thumbnail with OCR label */}
                  <div
                    className={`relative rounded overflow-hidden h-20 bg-slate-900 border-2 ${
                      isActive ? 'border-emerald-500' : 'border-outline-variant'
                    }`}
                  >
                    <img
                      src={seg.plateImage}
                      alt={`Biển số đoạn #${seg.id}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none'
                      }}
                    />
                    <div className="absolute bottom-0 inset-x-0 bg-[#0F172A]/90 text-white font-mono text-code-tabular text-[10px] text-center font-bold py-0.5">
                      {seg.plate}
                    </div>
                    {seg.machineStatusLabel && (
                      <span className="absolute top-1 right-1 bg-slate-900/80 text-white font-mono text-[9px] px-1.5 py-0.5 rounded font-semibold border border-slate-700">
                        {seg.machineStatusLabel}
                      </span>
                    )}
                  </div>
                </div>

                {/* Metadata & Technical Details */}
                <div className="space-y-1.5 mb-space-md text-body-sm bg-slate-50/70 p-2 rounded-lg border border-slate-100">
                  <div className="flex items-center justify-between text-secondary">
                    <span className="font-label-sm text-label-sm">Trạng thái máy đọc:</span>
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-white text-slate-800 border border-slate-200">
                      {seg.machineStatusLabel || 'Chờ OCR'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-secondary">
                    <span className="font-label-sm text-label-sm">Mô hình AI:</span>
                    <span className="font-mono text-[11px] font-medium text-slate-700">
                      {seg.methodLabel || 'Joint 5-Frame CTC'}
                    </span>
                  </div>

                  {seg.confidenceStatus && <div className="flex flex-wrap items-center justify-between gap-2 text-secondary"><span>Độ tin cậy OCR:</span><StatusBadge map={CONFIDENCE_STATUS} value={seg.confidenceStatus} /></div>}
                  {seg.formatValid !== undefined && (
                    <div className="flex items-center justify-between text-secondary">
                      <span className="font-label-sm text-label-sm">Định dạng biển số:</span>
                      <span className={`text-[11px] font-semibold ${seg.formatValid ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {seg.formatValid ? '✓ Đúng chuẩn' : '⚠ Chưa chuẩn'}
                      </span>
                    </div>
                  )}

                  {seg.similarity > 0 && (
                    <div className="flex items-center justify-between text-secondary">
                      <span className="font-label-sm text-label-sm">Độ khớp tìm kiếm:</span>
                      <span className="font-mono text-xs font-bold text-blue-600">
                        {seg.similarity}%
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 pt-1 font-label-sm text-[11px] text-secondary border-t border-slate-200/60">
                    <div>
                      Thời lượng: <strong className="text-on-surface">{seg.duration}</strong>
                    </div>
                    <div>
                      Khung hình: <strong className="text-on-surface">{seg.frame}</strong>
                    </div>
                  </div>
                </div>

                {/* Action Buttons Bar */}
                <div className="grid grid-cols-3 gap-1.5 pt-space-xs border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                  {isActive ? (
                    <button
                      type="button"
                      className="bg-emerald-600 text-white text-[11px] font-label-md py-1.5 rounded flex items-center justify-center gap-0.5 shadow-sm font-semibold"
                    >
                      <MaterialIcon name="play_circle" className="text-[14px]" />
                      <span>Đang phát</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectSegment(seg)}
                      className="bg-surface-container-low hover:bg-surface-container text-primary text-[11px] font-label-md py-1.5 rounded flex items-center justify-center gap-0.5 transition-colors font-semibold cursor-pointer"
                    >
                      <MaterialIcon name="play_arrow" className="text-[14px]" />
                      <span>Xem</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onEditPlate && onEditPlate(seg)}
                    className="bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 text-[11px] font-label-md py-1.5 rounded flex items-center justify-center gap-0.5 transition-colors font-medium cursor-pointer"
                    title="Duyệt hoặc nhập biển số xe này"
                  >
                    <MaterialIcon name="edit" className="text-[14px]" />
                    <span>Duyệt</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadPlateImage(seg.plateImage || seg.fullImage, seg.plate)}
                    className="bg-white border border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 text-slate-700 text-[11px] font-label-md py-1.5 rounded flex items-center justify-center gap-1 transition-colors cursor-pointer shadow-xs font-medium"
                    title="Tải ảnh biển số xe về máy"
                  >
                    <MaterialIcon name="download" className="text-[14px] text-emerald-600" />
                    <span>Tải biển số</span>
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Footer Summary in Right Column */}
      <div className="p-space-sm bg-surface-container-lowest border-t border-outline-variant flex items-center justify-between text-secondary font-label-sm text-[11px] shrink-0">
        <span className="flex items-center gap-1">
          <MaterialIcon name="check_circle" className="text-[14px] text-emerald-600" />
          <span>Mô hình: YOLO11 + BoT-SORT ALPR</span>
        </span>
        <span className="font-mono text-code-sm">Trực tiếp từ Backend</span>
      </div>
    </section>
  )
}

export default SegmentCardsList

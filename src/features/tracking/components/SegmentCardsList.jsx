import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Top K Forensic Evidence Segments List (Right 35% Panel)
 */
export function SegmentCardsList({
  segments = [],
  activeSegmentId = 1,
  onSelectSegment,
  onDownloadClip,
  onPinEvidence,
}) {
  return (
    <section className="lg:w-[35%] w-full flex flex-col bg-background h-full overflow-hidden select-none">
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
        <span className="bg-primary/10 text-primary font-mono text-code-sm font-semibold px-2 py-1 rounded-full border border-primary/20">
          K = {segments.length} đoạn khớp
        </span>
      </div>

      {/* Scrollable Segment Cards Area */}
      <div className="flex-1 overflow-y-auto p-space-md space-y-space-md">
        {segments.map((seg) => {
          const isActive = seg.id === activeSegmentId
          const isHighConfidence = seg.confidence >= 90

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
              {/* Card Header Badges */}
              <div className="flex items-center justify-between mb-space-sm">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-headline-sm text-xs font-bold px-2 py-0.5 rounded shadow-sm text-white ${
                      seg.isTop
                        ? 'bg-emerald-600'
                        : 'bg-slate-700'
                    }`}
                  >
                    #{seg.id} {seg.isTop ? '(Tốt nhất)' : ''}
                  </span>

                  <span
                    className={`border font-label-sm text-[11px] font-semibold px-2 py-0.5 rounded flex items-center gap-1 ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                        : isHighConfidence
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
                  {seg.ocrConfidence && (
                    <span className="absolute top-1 right-1 bg-emerald-600 text-white font-mono text-[8px] px-1 rounded font-bold">
                      {seg.ocrConfidence}
                    </span>
                  )}
                </div>
              </div>

              {/* Metadata & Confidence Metric */}
              <div className="space-y-1.5 mb-space-md text-body-sm">
                <div className="flex items-center justify-between text-secondary">
                  <span className="font-label-sm text-label-sm">Độ tin cậy nhận diện:</span>
                  <span
                    className={`font-mono text-code-tabular font-bold text-body-md ${
                      isHighConfidence ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {seg.confidenceLabel}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isHighConfidence ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${seg.confidence}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 pt-1 font-label-sm text-[11px] text-secondary">
                  <div>
                    Thời lượng trích xuất: <strong className="text-on-surface">{seg.duration}</strong>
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
                    className="bg-emerald-600 text-white text-xs font-label-md py-1.5 rounded flex items-center justify-center gap-1 shadow-sm font-semibold"
                  >
                    <MaterialIcon name="play_circle" className="text-[16px]" />
                    <span>Đang phát</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectSegment(seg)}
                    className="bg-surface-container-low hover:bg-surface-container text-primary text-xs font-label-md py-1.5 rounded flex items-center justify-center gap-1 transition-colors font-semibold"
                  >
                    <MaterialIcon name="play_arrow" className="text-[16px]" />
                    <span>Xem ngay</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (onDownloadClip) onDownloadClip(seg)
                    else alert(`Bắt đầu tải tệp video trích xuất đoạn #${seg.id} (${seg.duration})...`)
                  }}
                  className="bg-white border border-outline-variant hover:bg-surface-container text-on-surface text-xs font-label-md py-1.5 rounded flex items-center justify-center gap-1 transition-colors"
                  title="Tải đoạn clip"
                >
                  <MaterialIcon name="download" className="text-[16px]" />
                  <span>Tải clip</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (onPinEvidence) onPinEvidence(seg)
                    else alert(`Đã ghim đoạn #${seg.id} làm chứng cứ số vào hồ sơ vụ việc.`)
                  }}
                  className="bg-white border border-outline-variant hover:bg-surface-container text-primary text-xs font-label-md py-1.5 rounded flex items-center justify-center gap-1 transition-colors"
                  title="Đánh dấu bằng chứng pháp lý"
                >
                  <MaterialIcon name="bookmark" className="text-[16px]" />
                  <span>Ghim hồ sơ</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Forensic Footer Summary in Right Column */}
      <div className="p-space-sm bg-surface-container-lowest border-t border-outline-variant flex items-center justify-between text-secondary font-label-sm text-[11px] shrink-0">
        <span className="flex items-center gap-1">
          <MaterialIcon name="check_circle" className="text-[14px] text-emerald-600" />
          <span>AI Model: YOLOv8-ForensicALPR v2.4</span>
        </span>
        <span className="font-mono text-code-sm">Thời gian trích xuất: 1.84 giây</span>
      </div>
    </section>
  )
}

export default SegmentCardsList

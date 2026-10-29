import { Badge, useToast } from '../../../ui'
import React, { useState } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { reportService } from '../services/reportService'
import { downloadPlateImage } from '../../../services/apiClient'

/**
 * Persistent Forensic Inspector & Case Preview Pane with Direct Review Capabilities
 */
export function ReportInspectorPane(props) {
  if (!props.caseData) return null
  return <InspectorContent key={props.caseData.rawId || props.caseData.id} {...props} />
}

function InspectorContent({ caseData, onClose, onCaseUpdated, onOpenVideoSession }) {

  const toast = useToast()
  const [isReviewing, setIsReviewing] = useState(false)
  const [showEditInput, setShowEditInput] = useState(false)
  const [correctedText, setCorrectedText] = useState(caseData.plate || '')
  const [reviewNote, setReviewNote] = useState('')

  const handleReview = async (action, newText = undefined) => {
    if (!caseData.rawId) return
    setIsReviewing(true)
    try {
      await reportService.reviewCase(caseData.rawId, {
        action,
        correctedText: newText,
        note: reviewNote || undefined,
        expectedRevision: caseData.revision ?? 0,
      })
      toast.success('Đã lưu kết quả kiểm duyệt.')
      setShowEditInput(false)
      if (onCaseUpdated) onCaseUpdated()
    } catch (err) {
      toast.error(err.message || 'Lỗi khi kiểm duyệt bản ghi.')
    } finally {
      setIsReviewing(false)
    }
  }

  return (
    <div className="report-inspector w-full xl:w-[380px] max-w-full bg-white border border-outline-variant rounded-xl flex flex-col shrink-0 overflow-hidden shadow-sm animate-fadeIn select-none">
      {/* Modal Header */}
      <div className="p-space-md border-b border-outline-variant bg-surface-bright flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MaterialIcon name="assignment" className="text-primary text-xl" />
          <div>
            <h3 className="font-semibold text-sm text-on-surface">
              Chi tiết hồ sơ {caseData.id}
            </h3>
            <span className="font-mono text-xs text-secondary">
              Mã đối tượng: {caseData.rawId ? caseData.rawId.substring(0, 8) : '---'}
            </span>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="Đóng" aria-label="Đóng chi tiết"
            className="p-1 rounded text-secondary hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            <MaterialIcon name="close" className="text-base" />
          </button>
        )}
      </div>

      {/* Document Body Scrollable */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Watch Video CTA Button */}
        {onOpenVideoSession && (
          <button
            type="button"
            onClick={() => onOpenVideoSession(caseData)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg text-xs font-semibold shadow-md shadow-blue-500/20 active:scale-98 transition-all cursor-pointer"
          >
            <MaterialIcon name="play_circle" className="text-lg" />
            <span>Xem video lúc xe xuất hiện ({caseData.videoTimeFormatted || `${caseData.startSeconds || 0}s`})</span>
          </button>
        )}

        {/* Case Summary */}
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-3.5 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-1.5">
            <span className="text-slate-500 font-medium">Xuất hiện trong video:</span>
            <span className="font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
              {caseData.videoTimeFormatted || '00:00:00'} ({caseData.videoTimeRange || `${caseData.startSeconds || 0}s`})
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-1.5">
            <span className="text-slate-500">Thời gian AI ghi nhận:</span>
            <span className="font-mono text-slate-700">{caseData.timestampFormatted}</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-1.5">
            <span className="text-slate-500">Biển kiểm soát:</span>
            <span className="font-mono font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-slate-200 tracking-wider">
              {caseData.plate}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-1.5">
            <span className="text-slate-500">Trạng thái máy đọc:</span>
            <span className="font-mono font-semibold text-slate-800">
              {caseData.machineStatusLabel || 'Chờ OCR'}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-1.5">
            <span className="text-slate-500">Độ tin cậy OCR:</span>
            <Badge tone={caseData.confidenceTone}>{caseData.confidenceStatus ? caseData.confidenceLabel : 'Chưa có đánh giá'}</Badge>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-1.5">
            <span className="text-slate-500">Mô hình nhận diện:</span>
            <span className="font-mono font-medium text-slate-700">
              {caseData.recognitionMethod || 'Joint 5-Frame CTC'}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-1.5">
            <span className="text-slate-500">Trạng thái duyệt:</span>
            <span
              className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
                caseData.status === 'verified'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {caseData.statusLabel}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Nguồn video:</span>
            <span className="font-mono text-slate-800 truncate max-w-[200px]">{caseData.videoSource}</span>
          </div>
        </div>

        {/* Keyframe & Cropped Plate Image */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <MaterialIcon name="photo_camera" className="text-base text-blue-600" />
              <span>Ảnh trích xuất bằng chứng (ALPR Evidence)</span>
            </span>
            {caseData.croppedPlateImage && (
              <button
                type="button"
                onClick={() => downloadPlateImage(caseData.croppedPlateImage, caseData.plate)}
                className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 font-semibold px-2 py-0.5 rounded cursor-pointer transition-colors shadow-xs"
                title="Tải ảnh biển số xe về máy"
              >
                <MaterialIcon name="download" className="text-sm" />
                <span>Tải ảnh</span>
              </button>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-950 min-h-[140px] flex items-center justify-center p-2.5">
            {caseData.croppedPlateImage ? (
              <img
                src={caseData.croppedPlateImage}
                alt="Ảnh biển số xe"
                className="max-h-36 object-contain rounded"
              />
            ) : (
              <div className="text-center text-slate-500 text-xs py-8">
                <MaterialIcon name="image_not_supported" className="text-3xl block mx-auto mb-1 text-slate-600" />
                <span>Không có ảnh đính kèm cho bản ghi này</span>
              </div>
            )}
          </div>
        </div>

        {/* Quick Review Actions */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
          <span className="text-xs font-bold text-slate-800 block">
            Thao tác kiểm duyệt bản ghi:
          </span>

          {showEditInput ? (
            <div className="space-y-2">
              <input
                type="text"
                value={correctedText}
                onChange={(e) => setCorrectedText(e.target.value.toUpperCase())}
                placeholder="Nhập biển số chính xác..."
                className="w-full px-3 py-1.5 text-xs font-mono font-bold uppercase bg-white border border-slate-300 rounded-lg outline-none focus:border-blue-500"
              />
              <input
                type="text"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Ghi chú thẩm định..."
                className="w-full px-3 py-1 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-blue-500"
              />
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowEditInput(false)}
                  className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200 rounded"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={isReviewing || !correctedText.trim()}
                  onClick={() => handleReview('correct', correctedText.trim())}
                  className="px-3 py-1 text-xs font-semibold bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  {isReviewing ? 'Đang lưu...' : 'Lưu biển số'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isReviewing}
                onClick={() => handleReview('confirm')}
                className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold transition-colors"
              >
                <MaterialIcon name="check_circle" className="text-sm" />
                <span>Xác nhận</span>
              </button>

              <button
                type="button"
                disabled={isReviewing}
                onClick={() => setShowEditInput(true)}
                className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 rounded-lg text-xs font-semibold transition-colors"
              >
                <MaterialIcon name="edit" className="text-sm" />
                <span>Sửa biển số</span>
              </button>

              <button
                type="button"
                disabled={isReviewing}
                onClick={() => handleReview('unreadable')}
                className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-semibold transition-colors"
              >
                <MaterialIcon name="visibility_off" className="text-sm" />
                <span>Không rõ</span>
              </button>

              <button
                type="button"
                disabled={isReviewing}
                onClick={() => handleReview('reject')}
                className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-lg text-xs font-semibold transition-colors"
              >
                <MaterialIcon name="cancel" className="text-sm" />
                <span>Loại bỏ</span>
              </button>
            </div>
          )}
        </div>

        {/* Tracking Details */}
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 space-y-1.5 text-xs text-slate-600">
          <div className="flex justify-between">
            <span>Mã đối tượng:</span>
            <span className="font-mono font-semibold text-slate-900">{caseData.frameInfo}</span>
          </div>
          <div className="flex justify-between">
            <span>Camera xử lý:</span>
            <span className="font-mono text-slate-900">{caseData.cameraNode}</span>
          </div>
          <div className="flex justify-between">
            <span>Người kiểm tra:</span>
            <span className="text-slate-900">{caseData.investigator}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ReportInspectorPane

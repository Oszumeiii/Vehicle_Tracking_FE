import { useModalDialog } from '../../../ui/useModalDialog'
import React, { useState } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

export function ReviewModal(props) {
  if (!props.isOpen || !props.segment) return null
  return <ReviewForm key={props.segment.rawId || props.segment.id} {...props} />
}

function ReviewForm({
  onClose,
  segment,
  onSaveReview,
  isSaving = false,
  error = '',
}) {

  const dialogRef = useModalDialog(true)
  const [action, setAction] = useState('correct')
  const [correctedText, setCorrectedText] = useState(
    segment.hasRealPlate ? segment.plate : ''
  )
  const [note, setNote] = useState('')
  const [textError, setTextError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (action === 'correct' && !correctedText.trim()) {
      setTextError('Vui lòng nhập biển số chính xác khi chọn hành động Sửa / Nhập biển số.')
      return
    }
    setTextError('')

    onSaveReview({
      appearanceId: segment.rawId,
      action,
      correctedText: action === 'correct' ? correctedText.trim().replace(/[^A-Za-z0-9]/g, '').toUpperCase() : undefined,
      note: note.trim() || undefined,
      expectedRevision: segment.revision || 0,
    })
  }

  return (
    <dialog ref={dialogRef} aria-label="Kiểm duyệt biển số" onCancel={(event) => { event.preventDefault(); if (!isSaving) onClose() }} className="ui-dialog w-[calc(100%-2rem)] max-w-md p-0 border-0 rounded-2xl max-h-[90dvh] overflow-y-auto">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <MaterialIcon name="verified" className="text-xl" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Kiểm Duyệt Biển Số Xe #{segment.sourceTrackId || segment.id}
              </h3>
              <p className="text-[11px] text-slate-500">
                Đối chiếu bằng chứng trước khi lưu kết quả.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng kiểm duyệt" disabled={isSaving}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <MaterialIcon name="close" className="text-base" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Crop Preview */}
          <div className="bg-slate-950 rounded-xl p-3 flex flex-col items-center justify-center border border-slate-800">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 mb-1.5 font-mono">
              Ảnh crop biển số trích xuất
            </span>
            {segment.plateImage || segment.fullImage ? (
              <img
                src={segment.plateImage || segment.fullImage}
                alt="Biển số xe"
                className="max-h-24 object-contain rounded border border-slate-800"
              />
            ) : (
              <span className="text-xs text-slate-500">Không có ảnh crop</span>
            )}
          </div>

          {/* Action Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Hành động kiểm duyệt:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'confirm', label: 'Xác nhận OCR', icon: 'check_circle', color: 'emerald' },
                { id: 'correct', label: 'Sửa / Nhập tay', icon: 'edit', color: 'blue' },
                { id: 'unreadable', label: 'Không đọc được', icon: 'visibility_off', color: 'amber' },
                { id: 'reject', label: 'Loại bỏ sai', icon: 'cancel', color: 'rose' },
              ].map((opt) => {
                const isSelected = action === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAction(opt.id)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                      isSelected
                        ? opt.color === 'emerald'
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-xs'
                          : opt.color === 'blue'
                          ? 'border-blue-500 bg-blue-50 text-blue-800 shadow-xs'
                          : opt.color === 'amber'
                          ? 'border-amber-500 bg-amber-50 text-amber-800 shadow-xs'
                          : 'border-rose-500 bg-rose-50 text-rose-800 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <MaterialIcon name={opt.icon} className="text-base" />
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Corrected Text Input (When action is 'correct') */}
          {action === 'correct' && (
            <div>
              <label htmlFor="review-plate" className="block text-xs font-semibold text-slate-700 mb-1">
                Biển kiểm soát chuẩn:
              </label>
              <input
                id="review-plate" type="text"
                value={correctedText}
                onChange={(e) => setCorrectedText(e.target.value.toUpperCase())}
                placeholder="Nhập biển số (ví dụ: 43A-123.45)..."
                autoFocus
                className="w-full px-3 py-2 text-sm font-mono font-bold uppercase bg-slate-50 border border-slate-300 rounded-lg outline-none focus:border-blue-500 focus:bg-white transition-all tracking-wider"
              />
            </div>
          )}

          {/* Note Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ghi chú thẩm định (Tùy chọn):
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Đối chiếu keyframe camera PTZ 02..."
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg outline-none focus:border-blue-500 focus:bg-white transition-all"
            />
          </div>

          {(textError || error) && (
            <p role="alert" className="p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">{textError || error}</p>
          )}

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-all shadow-sm active:scale-95 disabled:opacity-50 flex items-center gap-1.5"
            >
              <MaterialIcon
                name={isSaving ? 'progress_activity' : 'save'}
                className={`text-sm ${isSaving ? 'animate-spin' : ''}`}
              />
              <span>{isSaving ? 'Đang lưu...' : 'Lưu kết quả'}</span>
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}

export default ReviewModal

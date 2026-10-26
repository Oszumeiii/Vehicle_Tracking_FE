import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Interactive Reports and Cases Table
 */
export function ReportsTable({
  cases = [],
  selectedCaseId,
  onSelectCase,
  onOpenVideoSession,
  onExportPdf,
}) {
  return (
    <div className="flex-1 flex flex-col bg-surface-container-lowest rounded-lg border border-outline-variant overflow-hidden select-none">
      {/* Table Headings */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-surface-container-low/70 border-b border-outline-variant text-secondary font-label-md text-label-md">
              <th className="py-2.5 px-3 font-semibold w-32">Mã hồ sơ</th>
              <th className="py-2.5 px-3 font-semibold w-36">Biển số xe</th>
              <th className="py-2.5 px-3 font-semibold">Video nguồn</th>
              <th className="py-2.5 px-3 font-semibold w-48">Thời điểm xuất hiện (video)</th>
              <th className="py-2.5 px-3 font-semibold w-36">Trạng thái máy đọc</th>
              <th className="py-2.5 px-3 font-semibold w-36">Trạng thái duyệt</th>
              <th className="py-2.5 px-3 font-semibold text-right w-44">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/60 font-body-md text-body-md">
            {cases.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-16 text-center text-secondary">
                  <MaterialIcon name="search_off" className="text-5xl text-slate-300 block mb-3 mx-auto" />
                  <span className="text-base font-semibold text-slate-700 block">Không tìm thấy hồ sơ nào</span>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    Chưa có lượt xuất hiện nào khớp với bộ lọc. Hãy tải lên video giám sát để hệ thống ghi nhận hồ sơ.
                  </p>
                </td>
              </tr>
            ) : (
              cases.map((c) => {
                const isSelected = selectedCaseId === c.id
                const isVerified = c.status === 'verified'

                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCase(c)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50 border-l-4 border-l-blue-600'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    {/* ID */}
                    <td className="py-3 px-3">
                      <span className="font-mono text-xs font-semibold text-slate-700">
                        {c.id}
                      </span>
                    </td>

                    {/* License Plate */}
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded border border-slate-300 bg-white font-mono font-bold text-slate-900 tracking-wider">
                        {c.plate}
                      </span>
                    </td>

                    {/* Video Source */}
                    <td className="py-3 px-3">
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-800 truncate max-w-[200px]" title={c.videoSource}>
                          {c.videoSource}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          Thời lượng: {c.videoDuration}
                        </span>
                      </div>
                    </td>

                    {/* Video Appearance Time */}
                    <td className="py-3 px-3">
                      <div className="flex flex-col">
                        <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 inline-block w-fit">
                          {c.videoTimeFormatted || `${c.startSeconds || 0}s`}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 mt-0.5">
                          {c.videoTimeRange || `Đoạn ${c.videoDuration}`}
                        </span>
                      </div>
                    </td>

                    {/* Machine Status */}
                    <td className="py-3 px-3">
                      <span
                        className={`font-mono text-xs font-semibold px-2 py-0.5 rounded border ${
                          c.machineStatus === 'readable'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : c.machineStatus === 'ambiguous'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {c.machineStatusLabel || 'Chờ OCR'}
                      </span>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${
                          isVerified
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${isVerified ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        {c.statusLabel}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenVideoSession) onOpenVideoSession(c)
                        }}
                        className="inline-flex items-center gap-1 text-xs text-white bg-blue-600 hover:bg-blue-700 font-semibold px-2.5 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                        title={`Xem video chiếu đến lúc xe xuất hiện (${c.videoTimeFormatted || `${c.startSeconds || 0}s`})`}
                      >
                        <MaterialIcon name="play_circle" className="text-sm" />
                        <span>Xem video</span>
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer */}
      <div className="p-3 border-t border-outline-variant flex items-center justify-between bg-surface-bright text-xs text-slate-500">
        <span>Hiển thị {cases.length} bản ghi</span>
        <span>Cơ sở dữ liệu PostgreSQL (Local)</span>
      </div>
    </div>
  )
}

export default ReportsTable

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
    <div className="flex-1 flex flex-col bg-surface-container-lowest rounded-lg border border-outline-variant overflow-hidden">
      {/* Table Headings */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-surface-container-low/70 border-b border-outline-variant text-secondary font-label-md text-label-md select-none">
              <th className="py-2.5 px-3 font-semibold w-32">Mã vụ việc</th>
              <th className="py-2.5 px-3 font-semibold w-36">Biển số xe đã tìm</th>
              <th className="py-2.5 px-3 font-semibold">Video nguồn &amp; Thời lượng</th>
              <th className="py-2.5 px-3 font-semibold w-40">Thời gian tra cứu</th>
              <th className="py-2.5 px-3 font-semibold w-48">Top K đã lưu</th>
              <th className="py-2.5 px-3 font-semibold w-36">Trạng thái</th>
              <th className="py-2.5 px-3 font-semibold text-right w-44">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/60 font-body-md text-body-md">
            {cases.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-12 text-center text-secondary">
                  <MaterialIcon name="search_off" className="text-4xl text-slate-300 block mb-2 mx-auto" />
                  <span>Không tìm thấy hồ sơ vụ việc nào phù hợp với bộ lọc.</span>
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
                        ? 'bg-surface-container-low/50 border-l-4 border-l-primary hover:bg-surface-container-low'
                        : 'hover:bg-surface-bright'
                    }`}
                  >
                    {/* Case ID */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        {isSelected && (
                          <MaterialIcon name="folder_special" className="text-primary text-sm shrink-0" />
                        )}
                        <span
                          className={`font-mono text-code-tabular ${
                            isSelected ? 'font-bold text-primary' : 'font-medium text-on-surface'
                          }`}
                        >
                          {c.id}
                        </span>
                      </div>
                    </td>

                    {/* License Plate */}
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded border border-outline bg-surface-bright font-mono text-code-tabular font-bold text-on-surface shadow-xs tracking-wider">
                        {c.plate}
                      </span>
                    </td>

                    {/* Video Source & Specs */}
                    <td className="py-3 px-3">
                      <div className="flex flex-col">
                        <span className="font-medium text-on-surface truncate max-w-[200px]" title={c.videoSource}>
                          {c.videoSource}
                        </span>
                        <span className="font-mono text-code-sm text-secondary">
                          Độ dài: {c.videoDuration}
                        </span>
                      </div>
                    </td>

                    {/* Query Time */}
                    <td className="py-3 px-3">
                      <span className="font-mono text-code-sm text-secondary">
                        {c.queryTime}
                      </span>
                    </td>

                    {/* Top K Matches */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-surface-container font-mono text-code-sm font-medium text-primary">
                          {c.topKCount}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded border font-mono text-code-sm font-semibold ${
                            c.confidenceNumber >= 97
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {c.maxConfidence} max
                        </span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-label-sm text-label-sm font-semibold ${
                          isVerified
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isVerified ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                        />
                        {c.statusLabel}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenVideoSession) onOpenVideoSession(c)
                            else alert(`Mở lại phiên đối chiếu video cho vụ việc ${c.id} (${c.videoSource})`)
                          }}
                          className="p-1 rounded text-secondary hover:text-primary hover:bg-surface-container transition-colors"
                          title="Mở lại phiên xem video"
                        >
                          <MaterialIcon name="videocam" className="text-lg" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (onExportPdf) onExportPdf(c)
                            else onSelectCase(c)
                          }}
                          className={`px-2.5 py-1 rounded font-label-sm text-label-sm font-medium transition-colors flex items-center gap-1 ${
                            isSelected
                              ? 'bg-primary-container text-on-primary hover:bg-primary'
                              : 'bg-surface-container border border-outline-variant text-primary hover:bg-surface-variant'
                          }`}
                        >
                          <MaterialIcon name="picture_as_pdf" className="text-sm" />
                          <span>Xuất báo cáo (PDF)</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Pagination Footer */}
      <div className="p-space-md border-t border-outline-variant flex items-center justify-between bg-surface-bright select-none">
        <span className="font-mono text-code-sm text-secondary">
          Hiển thị 1 - {cases.length} trong tổng số <strong className="text-on-surface">1,482</strong> bản ghi vụ việc
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled
            className="w-7 h-7 rounded border border-outline-variant bg-surface-container-lowest text-secondary flex items-center justify-center hover:bg-surface-container-low disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <MaterialIcon name="chevron_left" className="text-sm" />
          </button>
          <button
            type="button"
            className="w-7 h-7 rounded border border-primary bg-primary text-on-primary font-mono text-code-sm font-semibold flex items-center justify-center"
          >
            1
          </button>
          <button
            type="button"
            className="w-7 h-7 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-code-sm flex items-center justify-center hover:bg-surface-container-low"
          >
            2
          </button>
          <button
            type="button"
            className="w-7 h-7 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-code-sm flex items-center justify-center hover:bg-surface-container-low"
          >
            3
          </button>
          <span className="text-secondary px-1 text-xs">...</span>
          <button
            type="button"
            className="w-7 h-7 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-code-sm flex items-center justify-center hover:bg-surface-container-low"
          >
            149
          </button>
          <button
            type="button"
            className="w-7 h-7 rounded border border-outline-variant bg-surface-container-lowest text-secondary flex items-center justify-center hover:bg-surface-container-low"
          >
            <MaterialIcon name="chevron_right" className="text-sm" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default ReportsTable

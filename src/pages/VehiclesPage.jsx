import { Badge, ErrorState } from '../ui'
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTabNavigate } from '../app/useTabNavigate'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { reportService } from '../features/reports/services/reportService'
import { downloadPlateImage } from '../services/apiClient'

export function VehiclesPage() {
  const onTabChange = useTabNavigate()
  const [vehicles, setVehicles] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [match, setMatch] = useState('contains')
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let isMounted = true
    const timer = setTimeout(() => {
      setLoading(true)
      setError(null)
      reportService.getCases({ search: searchQuery, match, limit: 100 }).then((data) => {
        if (isMounted) {
          setVehicles(data || [])
          setLoading(false)
        }
      }).catch((err) => { if (isMounted) { setError(err); setLoading(false) } })
    }, 150)
    return () => {
      isMounted = false
      clearTimeout(timer)
    }
  }, [searchQuery, match, retry])

  return (
    <div className="flex-1 min-h-0 flex flex-col p-6 overflow-y-auto bg-[#f8fafc] font-body-md text-on-surface">
          {/* Header */}
          <div className="mb-6 bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <MaterialIcon name="directions_car" className="text-2xl text-primary" />
                <h1 className="text-xl font-bold text-slate-900">Danh Sách Phương Tiện Nhận Diện</h1>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Quản lý các biển số xe đã được trích xuất và lưu vết từ video giám sát
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg border border-blue-200 font-semibold">
                Đã tải: {vehicles.length} lượt xuất hiện (tối đa 100)
              </span>
            </div>
          </div>

          {/* Search Toolbar */}
          <div className="mb-4 bg-white p-3 rounded-lg border border-slate-200 shadow-sm flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <MaterialIcon name="search" className="absolute left-3 top-2.5 text-slate-400 text-lg" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value.toUpperCase())}
                placeholder="Nhập biển số xe cần lọc (ví dụ: 43A-123.45)..."
                className="w-full pl-9 pr-4 py-1.5 text-sm font-mono uppercase bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:bg-white transition-all"
              />
            </div>
            <select
              aria-label="Cách so khớp biển số"
              value={match}
              onChange={(e) => setMatch(e.target.value)}
              className="py-1.5 px-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              title="Gần đúng: tìm cả biển bị đọc sai 1–2 ký tự dễ nhầm (0/D, 8/B, 5/S, 1/I, 2/Z, 6/G)"
            >
              <option value="contains">Chứa chuỗi</option>
              <option value="exact">Chính xác</option>
              <option value="fuzzy">Gần đúng</option>
            </select>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs text-slate-500 hover:text-slate-800 px-2 py-1"
              >
                Xóa tìm kiếm
              </button>
            )}
          </div>

          {/* Vehicle Table */}
          <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs">
                    <th className="py-3 px-4">Biển số nhận diện</th>
                    <th className="py-3 px-4">Mô hình AI</th>
                    <th className="py-3 px-4">Video nguồn</th>
                    <th className="py-3 px-4">Thời điểm xuất hiện (video)</th>
                    <th className="py-3 px-4">Trạng thái máy đọc</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {error ? <tr><td colSpan="6"><ErrorState error={error} onRetry={() => setRetry((value) => value + 1)} /></td></tr> : loading ? (
                    <tr>
                      <td colSpan="6" className="py-12 text-center text-slate-400">
                        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                        <span>Đang tải danh sách phương tiện...</span>
                      </td>
                    </tr>
                  ) : vehicles.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="py-16 text-center text-slate-400">
                        <MaterialIcon name="directions_car" className="text-5xl text-slate-300 block mx-auto mb-3" />
                        <h4 className="font-semibold text-slate-700 text-base">Chưa có phương tiện nào trong danh mục</h4>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                          Tải lên video giám sát tại Bàn làm việc để hệ thống AI phát hiện và tự động đồng bộ danh sách xe vào đây.
                        </p>
                        <button
                          type="button"
                          onClick={() => onTabChange && onTabChange('dashboard')}
                          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm"
                        >
                          <MaterialIcon name="videocam" className="text-base" />
                          <span>Vào Bàn làm việc tải video</span>
                        </button>
                      </td>
                    </tr>
                  ) : (
                    vehicles.map((v, idx) => (
                      <tr key={v.id || idx} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded tracking-wider">
                            {v.plate}
                          </span>
                          {v.matchDistance ? <Badge tone="warning" className="ml-2">khác {v.matchDistance} ký tự</Badge> : null}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-slate-700 font-semibold text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {v.recognitionMethod || 'Joint 5-Frame CTC'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono text-slate-600 truncate max-w-[200px]" title={v.videoSource}>
                          {v.videoSource}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 text-xs inline-block w-fit">
                              {v.videoTimeFormatted || `${v.startSeconds || 0}s`}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500 mt-0.5">
                              {v.videoTimeRange || `Đoạn ${v.videoDuration}`}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="space-y-1"><p>{v.machineStatusLabel}</p><Badge tone={v.confidenceTone}>{v.confidenceStatus ? v.confidenceLabel : 'Chưa có đánh giá tin cậy'}</Badge></div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => downloadPlateImage(v.croppedPlateImage || v.keyframeImage, v.plate)}
                              className="inline-flex items-center gap-1 text-xs text-slate-700 bg-white hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 border border-slate-200 font-semibold px-2 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                              title="Tải ảnh biển số xe về máy"
                            >
                              <MaterialIcon name="download" className="text-sm text-emerald-600" />
                              <span>Tải ảnh</span>
                            </button>

                            {v.origin === 'live' && (
                              <button
                                type="button"
                                onClick={() => navigate(`/journey?plate=${encodeURIComponent(v.plate)}`)}
                                className="inline-flex items-center gap-1 text-xs text-slate-700 bg-white hover:bg-blue-50 hover:text-blue-700 border border-slate-200 font-semibold px-2 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                                title="Xem xe này đã đi qua những camera nào"
                              >
                                <MaterialIcon name="route" className="text-sm text-blue-600" />
                                <span>Hành trình</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onTabChange && onTabChange('dashboard', {
                                jobId: v.jobId,
                                mediaId: v.mediaId,
                                appearanceId: v.rawId,
                                startSeconds: v.startSeconds,
                                endSeconds: v.endSeconds,
                                plate: v.plate,
                                videoSource: v.videoSource,
                              })}
                              className="inline-flex items-center gap-1 text-xs text-white bg-blue-600 hover:bg-blue-700 font-semibold px-2.5 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                              title={`Xem video chiếu đến lúc xe xuất hiện (${v.videoTimeFormatted || `${v.startSeconds || 0}s`})`}
                            >
                              <MaterialIcon name="play_circle" className="text-sm" />
                              <span>Xem lại video</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Summary */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500 select-none">
              <span>Đang hiển thị {vehicles.length} phương tiện trong hệ thống</span>
              <span>Cơ sở dữ liệu PostgreSQL ALPR</span>
            </div>
          </div>
    </div>
  )
}

export default VehiclesPage

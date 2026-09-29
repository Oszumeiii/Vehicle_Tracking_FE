import React from 'react'
import { MaterialIcon } from '../common/MaterialIcon'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { useClock } from '../../hooks/useClock'

export function ForensicDashboardPreview({ onTabChange }) {
  const { user, logout } = useAuth()
  const liveTime = useClock(7)

  const recentDetections = [
    { plate: '29A-882.14', type: 'Ô tô con', time: '14:22:10', location: 'Ngã tư Kim Mã - Liễu Giai (Cam 03)', confidence: '99.4%', status: 'Bình thường' },
    { plate: '30E-512.90', type: 'Xe tải nhẹ', time: '14:21:45', location: 'Cầu Nhật Tân - Hướng SB Nội Bài (Cam 12)', confidence: '98.8%', status: 'Khớp danh sách theo dõi', alert: true },
    { plate: '51F-631.02', type: 'Ô tô SUV', time: '14:20:18', location: 'Vành đai 3 - Nút giao BigC (Cam 08)', confidence: '99.1%', status: 'Bình thường' },
    { plate: '43B-019.88', type: 'Xe khách', time: '14:19:02', location: 'Trạm thu phí Pháp Vân (Cam 01)', confidence: '97.6%', status: 'Bình thường' },
  ]

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* Top Navigation */}
      <header className="bg-slate-900 text-white px-6 py-3 flex flex-wrap justify-between items-center border-b border-slate-800 shadow-md">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <MaterialIcon name="shield" className="text-[22px]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-wide">VAIS-Forensic ALPR</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-950 text-blue-300 border border-blue-800">
                  PROD v3.4.2
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Hệ thống Giám sát &amp; Truy vết Phương tiện Nghiệp vụ</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-4 text-xs font-semibold">
            <button
              type="button"
              className="text-blue-400 border-b-2 border-blue-400 pb-1"
            >
              Bàn làm việc
            </button>
            <button
              type="button"
              onClick={() => onTabChange && onTabChange('reports')}
              className="text-slate-400 hover:text-white pb-1 transition-colors"
            >
              Lịch sử &amp; Báo cáo
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-5 mt-2 sm:mt-0">
          <div className="hidden md:flex items-center gap-2 text-slate-300 font-mono text-xs bg-slate-800/80 px-3 py-1.5 rounded-md border border-slate-700">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>NODE: HN-CR04</span>
            <span className="text-slate-500">|</span>
            <span>{liveTime}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-white">{user?.name || 'Điều tra viên'}</div>
              <div className="text-[10px] text-slate-400 font-mono">{user?.badgeNumber || 'B-7729-HN'} • {user?.role || 'SENIOR_INVESTIGATOR'}</div>
            </div>
            <div className="w-8 h-8 rounded-full bg-blue-700 border border-blue-400/30 flex items-center justify-center font-bold text-xs text-white">
              {user?.name ? user.name.split(' ').pop()[0] : 'A'}
            </div>
            <button
              onClick={logout}
              className="ml-2 px-3 py-1.5 text-xs bg-slate-800 hover:bg-red-700 text-slate-200 hover:text-white rounded-md border border-slate-700 hover:border-red-600 transition-colors flex items-center gap-1.5"
              title="Đăng xuất khỏi phiên điều tra"
            >
              <MaterialIcon name="logout" className="text-[16px]" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
        {/* Welcome Banner */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-xs flex flex-wrap justify-between items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold uppercase tracking-wider mb-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Phiên xác thực bảo mật PKI đã kích hoạt
            </div>
            <h2 className="text-xl font-bold text-slate-900">Bàn Làm Việc Điều Tra Viên Giám Định Kỹ Thuật Số</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Đơn vị: {user?.department || 'Phòng Kỹ thuật Hình sự - Giám định ALPR'} | Mã trạm: {user?.stationId || 'CV-ALPR-04'}
            </p>
          </div>
          <div className="flex gap-2">
            <button className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors">
              <MaterialIcon name="add_circle" className="text-[16px]" />
              <span>Tạo Chuyên Án Mới</span>
            </button>
            <button className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-300 transition-colors">
              <MaterialIcon name="file_download" className="text-[16px]" />
              <span>Xuất Báo Cáo</span>
            </button>
          </div>
        </div>

        {/* Operational Metric KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Lượt nhận diện hôm nay</span>
              <MaterialIcon name="directions_car" className="text-[20px] text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">14,820</div>
            <div className="text-[11px] text-emerald-600 font-medium mt-1 flex items-center gap-1">
              <MaterialIcon name="trending_up" className="text-[14px]" />
              <span>+8.4% so với trung bình tuần</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Cảnh báo danh sách đen</span>
              <MaterialIcon name="notification_important" className="text-[20px] text-red-600" />
            </div>
            <div className="text-2xl font-bold text-red-600 mt-2">03 xe</div>
            <div className="text-[11px] text-red-600 font-medium mt-1 flex items-center gap-1">
              <MaterialIcon name="warning" className="text-[14px]" />
              <span>Yêu cầu xác minh hiện trường</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Camera trực tuyến</span>
              <MaterialIcon name="videocam" className="text-[20px] text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">24 / 24</div>
            <div className="text-[11px] text-slate-500 font-medium mt-1">100% camera kết nối ổn định</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Độ trễ suy luận AI</span>
              <MaterialIcon name="bolt" className="text-[20px] text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">32 ms</div>
            <div className="text-[11px] text-slate-500 font-medium mt-1">Chuẩn FIPS-140-2 Realtime</div>
          </div>
        </div>

        {/* ALPR Quick Query Bar */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
              <MaterialIcon name="search" className="text-blue-600 text-[18px]" />
              <span>Truy Vấn Nhanh Biển Số &amp; Lộ Trình Di Chuyển</span>
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">Thuật toán ALPR v4.1 Enhanced</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Biển kiểm soát (ví dụ: 29A-882.14, 30E*)</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400">
                  <MaterialIcon name="pin" className="text-[18px]" />
                </span>
                <input
                  type="text"
                  placeholder="Nhập biển số xe cần truy tìm..."
                  className="w-full h-10 pl-9 pr-3 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Khu vực trạm giám sát</label>
              <select className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white transition-all">
                <option>Tất cả các trạm (Toàn tuyến)</option>
                <option>Nội thành Hà Nội</option>
                <option>Tuyến Vành đai 3 &amp; Cao tốc</option>
                <option>Trạm thu phí cửa ngõ</option>
              </select>
            </div>

            <div className="flex items-end">
              <button className="w-full h-10 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-xs transition-colors">
                <MaterialIcon name="radar" className="text-[18px]" />
                <span>Bắt đầu rà quét</span>
              </button>
            </div>
          </div>
        </div>

        {/* Real-time Detections Stream Feed */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-sm text-slate-800">Nhật Ký Nhận Diện Biển Số Thời Gian Thực</h3>
              <p className="text-xs text-slate-500">Dữ liệu được mã hóa và đồng bộ từ 24 cụm cảm biến AI camera</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-[11px] font-mono text-emerald-600 font-semibold">STREAM LIVE</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[10px] border-b border-slate-200 tracking-wider">
                <tr>
                  <th className="px-4 py-3">Biển kiểm soát</th>
                  <th className="px-4 py-3">Loại xe</th>
                  <th className="px-4 py-3">Thời điểm</th>
                  <th className="px-4 py-3">Vị trí ghi nhận</th>
                  <th className="px-4 py-3">Độ tin cậy</th>
                  <th className="px-4 py-3">Trạng thái nghiệp vụ</th>
                  <th className="px-4 py-3 text-right">Tác vụ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {recentDetections.map((item, idx) => (
                  <tr key={idx} className={item.alert ? 'bg-red-50/60' : 'hover:bg-slate-50/80 transition-colors'}>
                    <td className="px-4 py-3 font-mono font-bold text-sm text-slate-900">
                      <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-300">
                        {item.plate}
                      </span>
                    </td>
                    <td className="px-4 py-3">{item.type}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{item.time}</td>
                    <td className="px-4 py-3 text-slate-800">{item.location}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono bg-blue-50 text-blue-700 border border-blue-200">
                        {item.confidence}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {item.alert ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 border border-red-200">
                          <MaterialIcon name="warning" className="text-[12px]" />
                          {item.status}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-600">
                          {item.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button className="text-blue-600 hover:text-blue-800 font-semibold text-xs inline-flex items-center gap-0.5">
                        <span>Chi tiết</span>
                        <MaterialIcon name="chevron_right" className="text-[16px]" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}

export default ForensicDashboardPreview

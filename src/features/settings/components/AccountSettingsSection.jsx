import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { useAuth } from '../../auth/hooks/useAuth'

/**
 * Khối 3: Thông tin tài khoản điều tra viên
 */
export function AccountSettingsSection({ onPasswordChange }) {
  const { user } = useAuth()

  const officerName = user?.name || 'Nguyễn Văn Hùng'
  const officerBadge = user?.badgeNumber || 'C54 - BCA'
  const officerEmail = user?.email || 'nguyenvana@gmail.com'

  const handlePasswordModal = () => {
    if (onPasswordChange) {
      onPasswordChange()
    } else {
      alert('Yêu cầu đổi mật khẩu: Vui lòng nhập mật khẩu hiện tại và mã xác thực 2FA OTP từ thiết bị chuyên dụng của Bộ Công An.')
    }
  }

  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden select-none">
      {/* Section Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563eb] flex items-center justify-center">
          <MaterialIcon name="badge" className="text-[18px]" />
        </div>
        <div>
          <h2 className="font-headline-sm text-headline-sm font-semibold text-slate-900">
            Thông tin tài khoản
          </h2>
          <p className="font-body-sm text-body-sm text-slate-500">
            Hồ sơ cán bộ điều tra và chứng thực phiên làm việc
          </p>
        </div>
      </div>

      <div className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200/80">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDlDuSt1OHE8cdgs1fprcUInq1lSdA5NSLnrpQNdcHF6pJiJuk3i4qDhNZFAQ6fvJmKHB3DMn1cqBhFwY3lwmbg75MGtgNgeJWi7VbS5ahNED8RxeCpgGFOxAfG53T0k8LQTlMRhh4M9wjAQrwt5RVi6mTfI5c6m_NOrHmlWcuvO3fKXK9-NQmOnQyEoLuN4Vt-dgUZuwysH2fHrHI1JX8L6z7auo87eLyPcRRCtKxNA_rdCM-hl-Y6Mg"
                alt="Huy hiệu điều tra viên"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none'
                }}
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h3 className="font-headline-sm text-headline-sm font-semibold text-slate-900">
                  {officerName}
                </h3>
                <span className="px-2 py-0.5 bg-blue-100 text-[#2563eb] text-xs font-semibold rounded-md border border-blue-200">
                  Mã hiệu: {officerBadge}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-slate-500 font-mono text-code-sm">
                {officerEmail}
              </p>
            </div>
          </div>

          {/* Nút bấm Đổi mật khẩu */}
          <button
            type="button"
            onClick={handlePasswordModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg font-label-md text-label-md transition-colors active:scale-95 shadow-xs self-start sm:self-auto shrink-0"
          >
            <MaterialIcon name="key" className="text-[16px] text-slate-500" />
            <span>Đổi mật khẩu</span>
          </button>
        </div>
      </div>
    </section>
  )
}

export default AccountSettingsSection

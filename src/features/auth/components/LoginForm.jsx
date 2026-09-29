import React, { useState } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { useAuth } from '../hooks/useAuth'
import { authService } from '../services/authService'

/**
 * Investigator Authentication Form
 * Supports PKI simulation, password visibility toggle, validation, and real-time state feedback
 */
export function LoginForm({ onSuccess }) {
  const { login } = useAuth()

  const [identifier, setIdentifier] = useState('canbo.dieutra@giamdinh.gov.vn')
  const [password, setPassword] = useState('TokenPassphrase#2025')
  const [rememberDevice, setRememberDevice] = useState(true)
  const [showPassword, setShowPassword] = useState(false)

  // Status states: 'idle' | 'validating' | 'loading' | 'success' | 'error'
  const [status, setStatus] = useState('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMessage('')

    // Client-side validation
    const { isValid, errors } = authService.validate(identifier, password)
    if (!isValid) {
      const firstError = Object.values(errors)[0]
      setErrorMessage(firstError)
      return
    }

    try {
      setStatus('loading')
      const session = await login({ identifier, password, rememberDevice })

      setStatus('success')
      if (onSuccess) {
        setTimeout(() => {
          onSuccess(session)
        }, 1200)
      } else {
        setTimeout(() => {
          setStatus('idle')
        }, 2000)
      }
    } catch (err) {
      setStatus('error')
      setErrorMessage(err.message || 'Xác thực không thành công. Vui lòng kiểm tra lại thông tin.')
    }
  }

  const isLoading = status === 'loading'
  const isSuccess = status === 'success'

  return (
    <form className="space-y-space-md" onSubmit={handleSubmit} noValidate>
      {/* Error Alert Banner */}
      {errorMessage && (
        <div 
          className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-error text-body-sm animate-fadeIn"
          role="alert"
        >
          <MaterialIcon name="error" className="text-[18px] shrink-0 mt-0.5 text-red-600" />
          <div className="flex-1">
            <span className="font-semibold block">Lỗi xác thực</span>
            <span>{errorMessage}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setErrorMessage('')}
            className="text-slate-400 hover:text-slate-600 p-0.5"
            aria-label="Đóng thông báo"
          >
            <MaterialIcon name="close" className="text-[16px]" />
          </button>
        </div>
      )}

      {/* Field 1: Officer ID / Email */}
      <div className="flex flex-col space-y-1">
        <div className="flex justify-between items-center">
          <label 
            className="text-label-md font-semibold text-slate-800" 
            htmlFor="investigator-id"
          >
            Email / Mã định danh điều tra viên
          </label>
          <span className="font-mono text-[10px] text-secondary">
            Định dạng PKI / e-ID
          </span>
        </div>

        <div className="relative flex items-center">
          <span className="absolute left-3 text-secondary flex items-center pointer-events-none">
            <MaterialIcon name="badge" className="text-[18px]" />
          </span>
          <input
            id="investigator-id"
            type="text"
            required
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            disabled={isLoading || isSuccess}
            placeholder="canbo.dieutra@giamdinh.gov.vn"
            className="w-full h-10 pl-9 pr-3 text-slate-800 bg-surface-container-lowest border border-slate-300 rounded-lg text-body-md placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 transition-all disabled:bg-slate-100 disabled:cursor-not-allowed"
          />
        </div>
      </div>

      {/* Field 2: Password */}
      <div className="flex flex-col space-y-1">
        <div className="flex justify-between items-center">
          <label 
            className="text-label-md font-semibold text-slate-800" 
            htmlFor="password"
          >
            Mật khẩu truy cập
          </label>
          <span className="text-label-sm text-secondary">
            Tiêu chuẩn FIPS-140-2
          </span>
        </div>

        <div className="relative flex items-center">
          <span className="absolute left-3 text-secondary flex items-center pointer-events-none">
            <MaterialIcon name="lock" className="text-[18px]" />
          </span>
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading || isSuccess}
            placeholder="••••••••••••••••"
            className="w-full h-10 pl-9 pr-10 text-slate-800 bg-surface-container-lowest border border-slate-300 rounded-lg text-body-md placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 transition-all disabled:bg-slate-100 disabled:cursor-not-allowed"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={isLoading || isSuccess}
            className="absolute right-2.5 p-1 text-secondary hover:text-slate-900 rounded-md focus:outline-none transition-colors"
            title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          >
            <MaterialIcon 
              name={showPassword ? 'visibility_off' : 'visibility'} 
              className="text-[18px]" 
            />
          </button>
        </div>
      </div>

      {/* Security Utilities Row: Remember Device & Forgot Password */}
      <div className="flex items-center justify-between pt-0.5 select-none">
        <label className="flex items-center gap-2 cursor-pointer group">
          <input
            type="checkbox"
            checked={rememberDevice}
            onChange={(e) => setRememberDevice(e.target.checked)}
            disabled={isLoading || isSuccess}
            className="w-4 h-4 rounded text-primary-container border-slate-300 focus:ring-primary-container/20 focus:ring-offset-0 cursor-pointer"
          />
          <span className="text-body-sm text-slate-700 group-hover:text-slate-900 transition-colors">
            Ghi nhớ phiên đăng nhập trên thiết bị chuyên dụng này
          </span>
        </label>
        <a
          href="#forgot-password"
          onClick={(e) => {
            e.preventDefault()
            alert('Vui lòng liên hệ Quản trị viên Trung tâm Dữ liệu hoặc hotline 1900-8198 để cấp lại khóa PKI.')
          }}
          className="text-label-md font-medium text-primary hover:text-blue-700 transition-colors whitespace-nowrap ml-2"
        >
          Quên mật khẩu?
        </a>
      </div>

      {/* Primary Submit Action Button */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={isLoading || isSuccess}
          className={`w-full h-11 text-white text-label-md font-semibold tracking-wide uppercase rounded-lg flex items-center justify-center gap-2 shadow-xs transition-all duration-200 active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-primary-container/40 focus:ring-offset-1 ${
            isSuccess
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : isLoading
              ? 'bg-primary-container opacity-90 cursor-wait'
              : 'bg-primary-container hover:bg-blue-700 active:bg-blue-800'
          }`}
        >
          {isLoading ? (
            <>
              <MaterialIcon name="progress_activity" className="text-[18px] animate-spin" />
              <span>ĐANG XÁC THỰC DANH TÍNH PKI...</span>
            </>
          ) : isSuccess ? (
            <>
              <MaterialIcon name="check_circle" className="text-[18px]" />
              <span>XÁC THỰC THÀNH CÔNG</span>
            </>
          ) : (
            <>
              <span>Đăng nhập hệ thống</span>
              <MaterialIcon name="arrow_forward" className="text-[18px]" />
            </>
          )}
        </button>
      </div>

      {/* Divider with Clean Badge */}
      <div className="relative my-space-lg flex items-center justify-center select-none pt-1">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200" />
        </div>
        <span className="relative px-3 bg-surface-container-lowest font-mono text-[10px] text-slate-400 uppercase tracking-widest">
          XÁC THỰC CÔNG VỤ
        </span>
      </div>

      {/* Footer Card Area: Switch to Register & Regulatory Warning */}
      <div className="flex flex-col items-center space-y-3 pt-1">
        <div className="text-body-md text-secondary select-none">
          <span>Chưa có tài khoản công vụ?</span>
          <a
            href="#register"
            onClick={(e) => {
              e.preventDefault()
              alert('Cổng đăng ký tài khoản công vụ yêu cầu chữ ký số Ban Cơ yếu Chính phủ hoặc giấy ủy quyền từ đơn vị công tác.')
            }}
            className="font-semibold text-primary hover:text-blue-700 ml-1.5 inline-flex items-center gap-0.5"
          >
            <span>Đăng ký ngay</span>
            <MaterialIcon name="open_in_new" className="text-[14px]" />
          </a>
        </div>

        {/* Compliance and PKI Digital Signature Notice */}
        <div className="w-full bg-slate-50 border border-slate-200/80 rounded-lg p-space-sm flex items-start gap-2.5 text-left">
          <MaterialIcon name="verified" className="text-primary text-[18px] shrink-0 mt-0.5" />
          <p className="text-[11px] leading-[15px] text-secondary">
            Yêu cầu xác thực chứng thư số chuyên dùng <strong>PKI / SmartCard</strong> và mã xác thực 2 lớp (2FA) theo Nghị định quy định về an ninh điều tra thông tin giao thông.
          </p>
        </div>
      </div>
    </form>
  )
}

export default LoginForm

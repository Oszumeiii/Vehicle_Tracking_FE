import React, { useRef, useState } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { useAuth } from '../hooks/useAuth'
import { authService } from '../services/authService'

/**
 * Investigator Authentication Form
 * Login-only interface connected to NestJS Backend & PostgreSQL Authentication
 */
export function LoginForm({ onSuccess }) {
  const { login } = useAuth()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [rememberDevice, setRememberDevice] = useState(true)
  const [showPassword, setShowPassword] = useState(false)

  // Status states: 'idle' | 'loading' | 'success' | 'error'
  const [status, setStatus] = useState('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const identifierRef = useRef(null)
  const passwordRef = useRef(null)
  const [showPasswordHelp, setShowPasswordHelp] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMessage('')
    if (status === 'loading' || status === 'success') return

    // Client-side validation
    const { isValid, errors } = authService.validate(identifier, password)
    setFieldErrors(errors)
    if (!isValid) {
      const firstError = Object.values(errors)[0]
      setErrorMessage(firstError)
      if (errors.identifier) identifierRef.current?.focus()
      else passwordRef.current?.focus()
      return
    }

    try {
      setStatus('loading')
      const session = await login({ identifier, password, rememberDevice })

      setStatus('success')
      if (onSuccess) {
        onSuccess(session)
      } else {
        setStatus('idle')
      }
    } catch (err) {
      setStatus('error')
      setErrorMessage(err.message || 'Xác thực tài khoản không thành công. Vui lòng kiểm tra lại thông tin.')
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
            <span className="font-semibold block text-red-800">Lỗi xác thực</span>
            <span className="text-red-700">{errorMessage}</span>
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

      {/* Field: User Email / Account */}
      <div className="flex flex-col space-y-1">
        <div className="flex justify-between items-center">
          <label className="text-label-md font-semibold text-slate-800" htmlFor="investigator-id">
            Email tài khoản
          </label>
          <span className="font-mono text-[10px] text-secondary">
            Tài khoản nghiệp vụ
          </span>
        </div>

        <div className="relative flex items-center">
          <span className="absolute left-3 text-secondary flex items-center pointer-events-none">
            <MaterialIcon name="mail" className="text-[18px]" />
          </span>
          <input
            id="investigator-id"
            ref={identifierRef}
            name="username"
            spellCheck={false}
            aria-invalid={Boolean(fieldErrors.identifier)}
            aria-describedby={fieldErrors.identifier ? 'identifier-error' : undefined}
            type="email"
            required
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            disabled={isLoading || isSuccess}
            placeholder="user@example.com"
            className="w-full h-10 pl-9 pr-3 text-slate-800 bg-surface-container-lowest border border-slate-300 rounded-lg text-body-md placeholder:text-outline focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all disabled:bg-slate-100 disabled:cursor-not-allowed"
          />
        </div>
        {fieldErrors.identifier && <p id="identifier-error" className="text-sm text-red-700">{fieldErrors.identifier}</p>}
      </div>

      {/* Field: Password */}
      <div className="flex flex-col space-y-1">
        <div className="flex justify-between items-center">
          <label className="text-label-md font-semibold text-slate-800" htmlFor="password">
            Mật khẩu truy cập
          </label>
          <span className="text-label-sm text-secondary">
            Tối thiểu 6 ký tự
          </span>
        </div>

        <div className="relative flex items-center">
          <span className="absolute left-3 text-secondary flex items-center pointer-events-none">
            <MaterialIcon name="lock" className="text-[18px]" />
          </span>
          <input
            id="password"
            ref={passwordRef}
            name="password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'password-error' : undefined}
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading || isSuccess}
            placeholder="••••••••"
            className="w-full h-10 pl-9 pr-10 text-slate-800 bg-surface-container-lowest border border-slate-300 rounded-lg text-body-md placeholder:text-outline focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all disabled:bg-slate-100 disabled:cursor-not-allowed"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={isLoading || isSuccess}
            className="absolute right-2.5 p-1 text-secondary hover:text-slate-900 rounded-md focus:outline-none transition-colors"
            title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-pressed={showPassword}
          >
            <MaterialIcon 
              name={showPassword ? 'visibility_off' : 'visibility'} 
              className="text-[18px]" 
            />
          </button>
        </div>
        {fieldErrors.password && <p id="password-error" className="text-sm text-red-700">{fieldErrors.password}</p>}
      </div>

      {/* Security Utilities Row: Remember Device & Forgot Password */}
      <div className="flex items-center justify-between pt-0.5 select-none">
        <label className="flex items-center gap-2 cursor-pointer group">
          <input
            type="checkbox"
            checked={rememberDevice}
            onChange={(e) => setRememberDevice(e.target.checked)}
            disabled={isLoading || isSuccess}
            className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-200 cursor-pointer"
          />
          <span className="text-body-sm text-slate-700 group-hover:text-slate-900 transition-colors">
            Ghi nhớ đăng nhập
          </span>
        </label>
        <button
          type="button"
          onClick={() => setShowPasswordHelp((visible) => !visible)}
          aria-expanded={showPasswordHelp}
          aria-controls="password-help"
          className="text-label-md font-medium text-blue-600 hover:text-blue-800 transition-colors whitespace-nowrap ml-2"
        >
          Quên mật khẩu?
        </button>
      </div>
      {showPasswordHelp && <p id="password-help" role="status" className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">Liên hệ quản trị viên hệ thống để được cấp lại mật khẩu.</p>}

      {/* Primary Submit Action Button */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={isLoading || isSuccess}
          className={`w-full h-11 text-white text-label-md font-semibold tracking-wide uppercase rounded-lg flex items-center justify-center gap-2 shadow-xs transition-all duration-200 active:scale-[0.99] focus:outline-none ${
            isSuccess
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : isLoading
              ? 'bg-blue-600 opacity-90 cursor-wait'
              : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'
          }`}
        >
          {isLoading ? (
            <>
              <MaterialIcon name="progress_activity" className="text-[18px] animate-spin" />
              <span>ĐANG XÁC THỰC...</span>
            </>
          ) : isSuccess ? (
            <>
              <MaterialIcon name="check_circle" className="text-[18px]" />
              <span>ĐĂNG NHẬP THÀNH CÔNG</span>
            </>
          ) : (
            <>
              <span>Đăng nhập hệ thống</span>
              <MaterialIcon name="arrow_forward" className="text-[18px]" />
            </>
          )}
        </button>
      </div>

      {/* Internal Security Policy Notice */}
      <div className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-left mt-3">
        <div className="flex items-start gap-2">
          <MaterialIcon name="lock" className="text-slate-600 text-[18px] shrink-0 mt-0.5" />
          <p className="text-[12px] leading-[17px] text-slate-600">
            <strong>Chính sách nội bộ:</strong> Đăng ký tài khoản mới không công khai. Việc cấp tài khoản chỉ được thực hiện bởi thành viên đã đăng nhập tại mục <em>Cài đặt hệ thống</em>.
          </p>
        </div>
      </div>
    </form>
  )
}

export default LoginForm

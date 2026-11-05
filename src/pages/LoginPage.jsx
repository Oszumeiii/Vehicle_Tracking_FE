import { useRef, useState } from 'react'
import { useAuth } from '../features/auth/hooks/useAuth'
import { authService } from '../features/auth/services/authService'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { Button, Checkbox, Field, Input, Notice, usePageTitle } from '../ui'

/** Sign-in: one card with email, password and "remember this device". Accounts are created by administrators. */
export function LoginPage({ onLoginSuccess }) {
  usePageTitle('Đăng nhập')
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [loading, setLoading] = useState(false)
  const emailRef = useRef(null)
  const passwordRef = useRef(null)

  const submit = async (event) => {
    event.preventDefault()
    if (loading) return
    setFailure('')
    const { isValid, errors: found } = authService.validate(email, password)
    setErrors(found)
    if (!isValid) {
      if (found.identifier) emailRef.current?.focus()
      else passwordRef.current?.focus()
      return
    }
    setLoading(true)
    try {
      const session = await login({ identifier: email, password, rememberDevice: remember })
      onLoginSuccess?.(session)
    } catch (error) {
      setFailure(error.message || 'Không đăng nhập được. Kiểm tra lại email và mật khẩu.')
      setLoading(false)
      passwordRef.current?.select()
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white" aria-hidden="true">
            <MaterialIcon name="plate" className="text-[20px]" />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Đăng nhập Vehicle Tracking</h1>
            <p className="mt-1 text-sm text-slate-500">Nhận diện biển số và truy vết phương tiện</p>
          </div>
        </div>

        <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6">
          {failure && <Notice tone="danger">{failure}</Notice>}
          <Field label="Email" error={errors.identifier}>
            {(props) => (
              <Input {...props} ref={emailRef} type="email" name="username" autoComplete="username" spellCheck={false} autoFocus value={email} onChange={(event) => setEmail(event.target.value)} disabled={loading} placeholder="ten@congty.vn" />
            )}
          </Field>
          <Field label="Mật khẩu" error={errors.password}>
            {(props) => (
              <div className="relative">
                <Input {...props} ref={passwordRef} type={showPassword ? 'text' : 'password'} name="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={loading} className="pr-10" />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-800"
                >
                  <MaterialIcon name={showPassword ? 'visibility_off' : 'visibility'} className="text-[16px]" />
                </button>
              </div>
            )}
          </Field>
          <Checkbox label="Ghi nhớ trên thiết bị này" checked={remember} onChange={(event) => setRemember(event.target.checked)} disabled={loading} />
          <Button type="submit" variant="primary" loading={loading} className="w-full">{loading ? 'Đang đăng nhập…' : 'Đăng nhập'}</Button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">Chưa có tài khoản hoặc quên mật khẩu? Liên hệ quản trị viên.</p>
      </div>
    </main>
  )
}

export default LoginPage

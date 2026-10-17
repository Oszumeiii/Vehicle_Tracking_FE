import { useState } from 'react'
import Icon from './Icon.jsx'

function LoginForm({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onLogin(email.trim(), password)
      setPassword('')
    } catch (loginError) {
      setError(loginError.message || 'Đăng nhập thất bại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="plate-search login-form" onSubmit={submit}>
      <div className="plate-search-heading"><span className="plate-search-icon"><Icon name="check" size={16} /></span><div><strong>Đăng nhập</strong><small>Tài khoản do quản trị viên cấp</small></div></div>
      <label htmlFor="login-email">Email</label>
      <input autoComplete="username" id="login-email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
      <label htmlFor="login-password">Mật khẩu</label>
      <input autoComplete="current-password" id="login-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
      {error && <span className="login-error" role="alert">{error}</span>}
      <button className="login-button" disabled={busy || !email.trim() || !password} type="submit">{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
    </form>
  )
}

function Sidebar({ authChecked, licensePlate, onLicensePlateChange, onLogin, onLogout, user }) {
  return (
    <aside className="sidebar plate-sidebar">
      <a className="brand" href="#workspace" aria-label="FrameLab trang chủ">
        <span className="brand-mark"><span /><span /><span /><span /></span>
        <span>frame<span className="brand-light">lab</span><small>VIDEO INTELLIGENCE</small></span>
      </a>
      {user ? (
        <div className="plate-search">
          <div className="plate-search-heading"><span className="plate-search-icon"><Icon name="search" size={16} /></span><div><strong>Tìm biển số</strong><small>License plate search</small></div></div>
          <label htmlFor="license-plate">Biển số xe</label>
          <input autoComplete="off" id="license-plate" maxLength={16} onChange={(event) => onLicensePlateChange(event.target.value.toUpperCase())} placeholder="VD: ABC1234" value={licensePlate} />
          <span className="plate-search-hint">Model đọc biển Brazil/Mercosul (ABC1234, ABC1D23). Kết quả lệch 1 ký tự được đánh dấu gần khớp.</span>
        </div>
      ) : (
        authChecked && <LoginForm onLogin={onLogin} />
      )}
      <div className="sidebar-note">
        <span className="sidebar-note-dot" />
        {user ? (
          <span className="sidebar-user"><span>{user.display_name || user.email}</span><button onClick={onLogout} type="button">Đăng xuất</button></span>
        ) : (
          <span>Chưa đăng nhập</span>
        )}
      </div>
      <div className="sidebar-version">FRAME EXTRACTION <span>API v2</span></div>
    </aside>
  )
}

export default Sidebar

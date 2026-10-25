/**
 * Authentication Service
 * Connects to NestJS Backend API v2 at http://localhost:3000/api/v2/auth
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v2'
const STORAGE_KEY = 'vais_forensic_auth_session'

export const authService = {
  /**
   * Validate login form data
   */
  validate(identifier, password) {
    const errors = {}
    if (!identifier || !identifier.trim()) {
      errors.identifier = 'Vui lòng nhập Email hoặc Tên đăng nhập'
    }
    if (!password) {
      errors.password = 'Vui lòng nhập mật khẩu truy cập'
    } else if (password.length < 6) {
      errors.password = 'Mật khẩu phải chứa ít nhất 6 ký tự'
    }
    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    }
  },

  /**
   * Authenticate user session
   * Connects to NestJS Backend API at /api/v2/auth/login and /api/v2/auth/me
   * @param {Object} credentials
   * @param {string} credentials.identifier
   * @param {string} credentials.password
   * @param {boolean} credentials.rememberDevice
   */
  async login({ identifier, password, rememberDevice }) {
    if (!identifier || !password) {
      throw new Error('Thông tin xác thực không đầy đủ.')
    }

    try {
      // 1. Authenticate with NestJS /api/v2/auth/login
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: identifier.trim().toLowerCase(),
          password,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        const token = data.access_token

        // 2. Fetch user profile from NestJS /api/v2/auth/me
        let rawUser = {}
        try {
          const meRes = await fetch(`${API_BASE_URL}/auth/me`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          })
          if (meRes.ok) {
            rawUser = await meRes.json()
          }
        } catch {}

        const sessionData = {
          token,
          access_token: token,
          token_type: data.token_type || 'bearer',
          user: {
            id: rawUser.id || 'USER-01',
            name: rawUser.display_name || rawUser.email?.split('@')[0] || identifier,
            email: rawUser.email || identifier,
            full_name: rawUser.display_name || '',
            role: rawUser.role || 'user',
            badgeNumber: rawUser.role === 'admin' ? 'ADMIN-01' : 'DEV-01',
            department: 'Ban Giám Sát & Truy Vết Xe',
            securityLevel: rawUser.role === 'admin' ? 'ADMIN' : 'INVESTIGATOR',
          },
          expiresAt: data.expires_at ? new Date(data.expires_at).getTime() : Date.now() + 8 * 3600 * 1000,
        }

        if (rememberDevice) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData))
        } else {
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData))
        }
        return sessionData
      } else {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || errorData.message || 'Xác thực tài khoản không thành công.')
      }
    } catch (err) {
      if (err.message && (err.message.includes('Failed to fetch') || err.message.includes('NetworkError'))) {
        throw new Error('Không thể kết nối đến máy chủ Backend (NestJS). Vui lòng đảm bảo backend đang chạy trên cổng 3000.')
      }
      throw err
    }
  },

  /**
   * Register or Create a new user account
   * On NestJS, user creation is handled by Admin via POST /api/v2/users
   */
  async register({ email, password, full_name, role = 'user' }) {
    if (password && password.length < 12) {
      throw new Error('Hệ thống NestJS yêu cầu mật khẩu người dùng phải có tối thiểu 12 ký tự.')
    }

    const currentSession = this.getCurrentSession()
    const headers = { 'Content-Type': 'application/json' }
    if (currentSession?.token) {
      headers.Authorization = `Bearer ${currentSession.token}`
    }

    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
        display_name: full_name || email.split('@')[0],
        role,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      if (response.status === 403 || response.status === 401) {
        throw new Error(
          'Hệ thống NestJS quy định chỉ có Quản trị viên (Admin) mới có quyền tạo tài khoản người dùng qua /api/v2/users. Vui lòng đăng nhập với tài khoản Admin hoặc liên hệ quản trị hệ thống.'
        )
      }
      throw new Error(errorData.detail || errorData.message || 'Tạo tài khoản thất bại.')
    }

    return await response.json()
  },

  /**
   * Get current session from storage
   */
  getCurrentSession() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY)
      if (!saved) return null
      const session = JSON.parse(saved)
      if (!session.token || session.token.startsWith('OFFLINE-AUTH-') || Date.now() > session.expiresAt) {
        this.logout()
        return null
      }
      return session
    } catch {
      return null
    }
  },

  /**
   * Terminate investigator session
   */
  async logout() {
    try {
      const session = this.getCurrentSession()
      if (session?.token) {
        fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.token}`,
          },
        }).catch(() => {})
      }
    } finally {
      localStorage.removeItem(STORAGE_KEY)
      sessionStorage.removeItem(STORAGE_KEY)
    }
  },
}

export default authService

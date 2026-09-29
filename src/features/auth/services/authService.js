/**
 * Enterprise Authentication Service
 * Simulates high-security PKI / e-ID authentication for VAIS-Forensic ALPR
 */

const STORAGE_KEY = 'vais_forensic_auth_session'

export const authService = {
  /**
   * Validate login form data
   */
  validate(identifier, password) {
    const errors = {}
    if (!identifier || !identifier.trim()) {
      errors.identifier = 'Vui lòng nhập Email hoặc Mã định danh điều tra viên'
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
   * Authenticate investigator via PKI / e-ID certificate
   * @param {Object} credentials
   * @param {string} credentials.identifier
   * @param {string} credentials.password
   * @param {boolean} credentials.rememberDevice
   */
  async login({ identifier, password, rememberDevice }) {
    // Simulate high-security enterprise network latency & PKI validation handshake
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // Mock validation logic
    if (!identifier || !password) {
      throw new Error('Thông tin xác thực không đầy đủ.')
    }

    const sessionData = {
      token: `PKI-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      user: {
        id: 'HN-INV-9941',
        name: 'Đại úy Nguyễn Văn A',
        email: identifier,
        badgeNumber: 'B-7729-HN',
        department: 'Phòng Kỹ thuật Hình sự - Giám định ALPR',
        role: 'SENIOR_INVESTIGATOR',
        securityLevel: 'LEVEL_3_CONFIDENTIAL',
        stationId: 'CV-ALPR-04',
        pkiFingerprint: 'SHA256:7e:21:4a:f9:90:bc:31:df',
      },
      expiresAt: Date.now() + 8 * 60 * 60 * 1000, // 8 hours
    }

    if (rememberDevice) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData))
    } else {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData))
    }

    return sessionData
  },

  /**
   * Get current session from storage
   */
  getCurrentSession() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY)
      if (!saved) return null
      const session = JSON.parse(saved)
      if (Date.now() > session.expiresAt) {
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
  logout() {
    localStorage.removeItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
  }
}

export default authService

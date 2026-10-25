import { apiRequest } from '../../../services/apiClient'

export const userService = {
  /**
   * List users (Admin only)
   */
  async getUsers({ limit = 50, offset = 0 } = {}) {
    return await apiRequest(`/users?limit=${limit}&offset=${offset}`)
  },

  /**
   * Create new user (Admin only)
   */
  async createUser({ email, password, display_name, role = 'user' }) {
    return await apiRequest('/users', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        display_name,
        role,
      }),
    })
  },

  /**
   * Patch user account (Admin only)
   */
  async patchUser(userId, { display_name, password, role, is_active }) {
    const payload = {}
    if (display_name !== undefined) payload.display_name = display_name
    if (password !== undefined) payload.password = password
    if (role !== undefined) payload.role = role
    if (is_active !== undefined) payload.is_active = is_active

    return await apiRequest(`/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
}

export default userService

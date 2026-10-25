import { apiRequest, API_BASE_URL, API_ORIGIN } from '../../../services/apiClient'

export const mediaService = {
  /**
   * List uploaded media assets
   */
  async getMediaList({ limit = 50, offset = 0 } = {}) {
    return await apiRequest(`/media?limit=${limit}&offset=${offset}`)
  },

  /**
   * Upload media file (multipart/form-data)
   */
  async uploadMedia(file) {
    const formData = new FormData()
    formData.append('file', file)
    return await apiRequest('/media', {
      method: 'POST',
      body: formData,
    })
  },

  /**
   * Delete media asset
   */
  async deleteMedia(mediaId) {
    return await apiRequest(`/media/${mediaId}`, {
      method: 'DELETE',
    })
  },

  /**
   * Get direct media stream URL
   */
  getMediaContentUrl(mediaId) {
    const token = localStorage.getItem('token') || ''
    return `${API_BASE_URL}/media/${mediaId}/content${token ? `?token=${token}` : ''}`
  },

  /**
   * Download original media file
   */
  downloadMedia(mediaId, originalName = 'media_file') {
    const token = localStorage.getItem('token') || ''
    const url = `${API_BASE_URL}/media/${mediaId}/content${token ? `?token=${token}` : ''}`
    const a = document.createElement('a')
    a.href = url
    a.download = originalName
    a.target = '_blank'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  },
}

export default mediaService

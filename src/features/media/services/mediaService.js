import { apiRequest } from '../../../services/apiClient'
import { tokenUrl } from '../../../lib/http.js'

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
    // reuse=true: uploading the same file again returns the copy already on the server.
    return await apiRequest('/media?reuse=true', {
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
    return tokenUrl(`/media/${mediaId}/content`)
  },

  /**
   * Download original media file
   */
  downloadMedia(mediaId, originalName = 'media_file') {
    const url = tokenUrl(`/media/${mediaId}/content`)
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

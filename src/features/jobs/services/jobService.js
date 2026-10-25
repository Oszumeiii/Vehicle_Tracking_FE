import { apiRequest, API_BASE_URL, getAuthHeader } from '../../../services/apiClient'

export const jobService = {
  /**
   * List recognition jobs with filters
   */
  async getJobs({ media_id, status, created_from, created_to, limit = 50, offset = 0 } = {}) {
    const params = new URLSearchParams()
    if (media_id) params.append('media_id', media_id)
    if (status) params.append('status', status)
    if (created_from) params.append('created_from', created_from)
    if (created_to) params.append('created_to', created_to)
    params.append('limit', String(limit))
    params.append('offset', String(offset))

    return await apiRequest(`/recognition-jobs?${params.toString()}`)
  },

  /**
   * Get single job status and statistics
   */
  async getJobById(jobId) {
    return await apiRequest(`/recognition-jobs/${jobId}`)
  },

  /**
   * Create a new recognition job
   */
  async createJob({ media_id, pipeline_id, input_mode = 'scene' }) {
    return await apiRequest('/recognition-jobs', {
      method: 'POST',
      body: JSON.stringify({
        media_id,
        pipeline_id,
        input_mode,
      }),
    })
  },

  /**
   * Get results (appearances) for a succeeded job
   */
  async getJobResults(jobId, { limit = 100, offset = 0 } = {}) {
    return await apiRequest(`/recognition-jobs/${jobId}/results?limit=${limit}&offset=${offset}`)
  },

  /**
   * Delete a finished job and derived evidence
   */
  async deleteJob(jobId) {
    return await apiRequest(`/recognition-jobs/${jobId}`, {
      method: 'DELETE',
    })
  },

  /**
   * Export job results to CSV
   */
  async exportCsv(jobId) {
    const res = await fetch(`${API_BASE_URL}/recognition-jobs/${jobId}/export?format=csv`, {
      headers: getAuthHeader(),
    })
    if (!res.ok) {
      throw new Error('Không thể tải tệp CSV xuất bản ghi.')
    }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `recognition-job-${jobId}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  },
}

export default jobService

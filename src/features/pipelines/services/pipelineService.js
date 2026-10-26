import { apiRequest } from '../../../services/apiClient'

export const pipelineService = {
  /**
   * List available recognition & prepare pipelines
   */
  async getPipelines() {
    const data = await apiRequest('/pipelines')
    return data.items || []
  },
}

export default pipelineService

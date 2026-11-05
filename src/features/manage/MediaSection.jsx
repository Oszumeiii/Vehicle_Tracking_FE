import { useNavigate, useSearchParams } from 'react-router-dom'
import { MediaList } from '../media/MediaList'
import { JobList } from '../jobs/JobList'
import { PageHeader, Tabs } from '../../ui'

/** Uploaded videos and recognition jobs. */
export function MediaSection() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'jobs' ? 'jobs' : 'media'
  return (
    <>
      <PageHeader title="Video & tác vụ" description="Video đã tải lên và các lần phân tích. Xóa ở đây để giải phóng dung lượng máy chủ." />
      <Tabs
        label="Video và tác vụ"
        className="mb-4"
        value={tab}
        onChange={(value) => setParams(value === 'jobs' ? { tab: 'jobs' } : {}, { replace: true })}
        tabs={[{ value: 'media', label: 'Video đã tải lên' }, { value: 'jobs', label: 'Tác vụ nhận diện' }]}
      />
      {tab === 'media' ? (
        <MediaList onSelect={(item) => navigate('/search', { state: { videoSession: { mediaId: item.id, videoSource: item.original_name, _sessionId: Date.now() } } })} />
      ) : (
        <JobList onOpen={(job) => navigate('/search', { state: { videoSession: { jobId: job.id, mediaId: job.media_id, videoSource: job.media_original_name, _sessionId: Date.now() } } })} />
      )}
    </>
  )
}

export default MediaSection

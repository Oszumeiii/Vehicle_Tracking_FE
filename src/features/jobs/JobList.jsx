import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { jobService } from './services/jobService'
import { jobProgress } from '../../lib/jobProgress'
import { JOB_STATUS } from '../../lib/labels'
import { formatDateTime, formatNumber, formatRelative, truncateMiddle } from '../../lib/format'
import { Button, ConfirmDialog, EmptyState, ErrorState, Menu, SegmentedControl, SkeletonList, StatusBadge, cx, useToast } from '../../ui'

const FILTERS = [
  { value: '', label: 'Tất cả' },
  { value: 'running', label: 'Đang chạy' },
  { value: 'succeeded', label: 'Hoàn tất' },
  { value: 'failed', label: 'Thất bại' },
]

/** Recognition jobs, refreshed every 5 s while one is running. `onOpen(job)` opens its results. */
export function JobList({ onOpen, currentJobId }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [status, setStatus] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const jobs = useQuery({
    queryKey: ['jobs', status],
    queryFn: () => jobService.getJobs({ status: status || undefined, limit: 50 }),
    refetchInterval: (query) => (query.state.data?.items || []).some((job) => job.status === 'running' || job.status === 'queued') ? 5000 : false,
  })
  const remove = useMutation({
    mutationFn: (job) => jobService.deleteJob(job.id),
    onSuccess: () => { toast.success('Đã xóa tác vụ và kết quả của nó.'); setPendingDelete(null); queryClient.invalidateQueries({ queryKey: ['jobs'] }) },
    onError: (error) => toast.error(error),
  })
  const exportCsv = (job) => jobService.exportCsv(job.id).catch((error) => toast.error(error.message || 'Không xuất được tệp CSV.'))
  const items = jobs.data?.items || []

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl size="sm" label="Lọc theo trạng thái" options={FILTERS} value={status} onChange={setStatus} />
        <Button size="sm" variant="ghost" icon="refresh" loading={jobs.isFetching && !jobs.isPending} onClick={() => jobs.refetch()}>Làm mới</Button>
      </div>
      {jobs.isPending ? <SkeletonList rows={4} /> : jobs.isError ? <ErrorState error={jobs.error} onRetry={() => jobs.refetch()} /> : !items.length ? (
        <EmptyState compact icon="history" title={status ? 'Không có tác vụ ở trạng thái này' : 'Chưa có tác vụ nhận diện'} description={status ? undefined : 'Mỗi lần phân tích một video sẽ tạo một tác vụ.'} />
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {items.map((job) => {
            const stats = job.statistics || {}
            const progress = jobProgress(job)
            const finished = job.status === 'succeeded' || job.status === 'failed'
            return (
              <li key={job.id} className={cx('flex items-start gap-3 px-4 py-3', job.id === currentJobId && 'bg-blue-50/60')}>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-base font-medium text-slate-900" title={job.media_original_name}>{truncateMiddle(job.media_original_name || 'Video', 40)}</p>
                    <StatusBadge map={JOB_STATUS} value={job.status} />
                    {job.id === currentJobId && <span className="text-sm text-blue-700">Đang xem</span>}
                  </div>
                  <p className="mt-0.5 text-sm text-slate-500">
                    <span title={formatDateTime(job.created_at, { seconds: true })}>{formatRelative(job.created_at)}</span>
                    {job.status === 'running' && <> · {progress.label}</>}
                    {job.status === 'succeeded' && stats.accepted_tracks !== undefined && <> · {formatNumber(stats.accepted_tracks)} xe</>}
                    {job.job_kind === 'detect_only' && <> · chỉ phát hiện</>}
                  </p>
                  {job.status === 'failed' && job.error_message && <p className="mt-1 text-sm text-red-700">{job.error_message}</p>}
                </div>
                {onOpen && <Button size="sm" onClick={() => onOpen(job)} disabled={job.id === currentJobId}>{job.status === 'succeeded' ? 'Xem kết quả' : job.status === 'failed' ? 'Xem lỗi' : 'Theo dõi'}</Button>}
                <Menu
                  label="Thao tác với tác vụ"
                  items={[
                    job.status === 'succeeded' && { label: 'Xuất CSV', icon: 'download', onClick: () => exportCsv(job) },
                    { label: 'Xóa tác vụ', icon: 'delete', danger: true, disabled: !finished, hint: finished ? undefined : 'Chỉ xóa được tác vụ đã kết thúc', onClick: () => setPendingDelete(job) },
                  ]}
                />
              </li>
            )
          })}
        </ul>
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Xóa tác vụ?"
        message="Biển số, ảnh và khung hình mà tác vụ này tạo ra sẽ bị xóa. Video gốc vẫn giữ."
        confirmLabel="Xóa tác vụ"
        danger
        loading={remove.isPending}
        onConfirm={() => remove.mutate(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}

export default JobList

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { replayAsLive } from '../../api/live.js'
import { mediaService } from './services/mediaService'
import { MaterialIcon } from '../../components/common/MaterialIcon'
import { formatBytes, formatDateTime, formatDuration, formatRelative, truncateMiddle } from '../../lib/format'
import { Button, ConfirmDialog, EmptyState, ErrorState, Menu, SkeletonList, useToast } from '../../ui'

/**
 * Uploaded videos and images. `onSelect(item)` adds a primary "Phân tích" action (search page);
 * without it the list is for management (Quản lý).
 */
export function MediaList({ onSelect, onNavigate }) {
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [pendingDelete, setPendingDelete] = useState(null)
  const media = useQuery({ queryKey: ['media'], queryFn: () => mediaService.getMediaList({ limit: 200 }) })

  const remove = useMutation({
    mutationFn: (item) => mediaService.deleteMedia(item.id),
    onSuccess: (_, item) => {
      toast.success(`Đã xóa ${item.original_name}.`)
      setPendingDelete(null)
      queryClient.invalidateQueries({ queryKey: ['media'] })
    },
    onError: (error) => toast.error(error.status === 409 ? 'Video đang được một tác vụ hoặc camera sử dụng. Xóa tác vụ hoặc camera đó trước.' : error),
  })
  const replay = useMutation({
    mutationFn: (item) => replayAsLive(item),
    onSuccess: (camera) => { onNavigate?.(); navigate(`/live?camera=${camera.id}`) },
    onError: (error) => toast.error(error.message || 'Không phát được video như camera live.'),
  })

  if (media.isPending) return <SkeletonList rows={5} />
  if (media.isError) return <ErrorState error={media.error} onRetry={() => media.refetch()} />
  const items = media.data?.items || []
  if (!items.length) return <EmptyState icon="video_library" title="Chưa có video nào" description="Video bạn tải lên ở trang Tra cứu video sẽ nằm ở đây." />

  return (
    <>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {items.map((item) => {
          const isVideo = item.media_type === 'video'
          const meta = [
            isVideo ? 'Video' : 'Ảnh',
            item.duration_seconds ? formatDuration(item.duration_seconds) : null,
            item.width && item.height ? `${item.width}×${item.height}` : null,
            formatBytes(item.size_bytes),
          ].filter(Boolean).join(' · ')
          return (
            <li key={item.id} className="flex items-center gap-3 px-4 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-500">
                <MaterialIcon name={isVideo ? 'video_file' : 'image'} className="text-[16px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-medium text-slate-900" title={item.original_name}>{truncateMiddle(item.original_name, 48)}</p>
                <p className="truncate text-sm text-slate-500">
                  {meta}
                  {item.uploaded_at && <> · <span title={formatDateTime(item.uploaded_at)}>tải lên {formatRelative(item.uploaded_at)}</span></>}
                </p>
              </div>
              {onSelect && <Button size="sm" onClick={() => onSelect(item)}>Phân tích</Button>}
              <Menu
                label={`Thao tác với ${item.original_name}`}
                items={[
                  isVideo && { label: 'Phát như camera live', icon: 'live_tv', hint: 'Nhận diện theo thời gian thực trên trang Camera live', disabled: replay.isPending, onClick: () => replay.mutate(item) },
                  { label: 'Tải về máy', icon: 'download', onClick: () => mediaService.downloadMedia(item.id, item.original_name) },
                  { label: 'Xóa', icon: 'delete', danger: true, onClick: () => setPendingDelete(item) },
                ]}
              />
            </li>
          )
        })}
      </ul>
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Xóa video?"
        message={pendingDelete && <><strong className="font-medium">{pendingDelete.original_name}</strong> sẽ bị xóa khỏi máy chủ. Không thể hoàn tác.</>}
        confirmLabel="Xóa video"
        danger
        loading={remove.isPending}
        onConfirm={() => remove.mutate(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}

export default MediaList

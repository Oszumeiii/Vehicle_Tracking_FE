import { useQuery } from '@tanstack/react-query'
import { http } from '../../lib/http.js'
import { formatBytes } from '../../lib/format'
import { storageLevel } from '../../lib/storage.js'
import { Badge, Button, Card, ErrorState, Notice, Stat } from '../../ui'

/**
 * Where the server's disk goes (administrators): free space against the guard that pauses live
 * sessions and refuses uploads, uploads, live evidence, camera recordings, duplicate uploads and
 * the retention of each camera.
 */
export function StoragePanel() {
  const storage = useQuery({ queryKey: ['system-storage'], queryFn: () => http('/system/storage'), refetchInterval: 60_000 })
  if (storage.isError) return <ErrorState compact error={storage.error} onRetry={() => storage.refetch()} />
  const s = storage.data
  const level = s ? storageLevel(s) : null
  return (
    <Card
      title="Dung lượng máy chủ"
      description="Camera live và video tải lên chiếm dung lượng nhiều nhất. Khi ổ còn dưới ngưỡng, hệ thống tạm dừng camera live và từ chối tải video lên."
      actions={<Button icon="refresh" loading={storage.isFetching} onClick={() => storage.refetch()}>Làm mới</Button>}
      className="mb-4"
    >
      {!s ? <p className="text-sm text-slate-500">Đang tải…</p> : (
        <>
          {level !== 'ok' && (
            <Notice tone={level === 'low' ? 'danger' : 'warning'} title={level === 'low' ? 'Ổ đĩa gần đầy: camera live đang tạm dừng' : 'Ổ đĩa sắp chạm ngưỡng'} className="mb-3">
              Còn {formatBytes(s.free_bytes)} trống, ngưỡng an toàn {formatBytes(s.min_free_bytes)}. Xóa video trùng hoặc không cần, phiên live cũ, hoặc đặt hạn lưu cho camera.
            </Notice>
          )}
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Stat label="Ổ đĩa còn trống" value={`${formatBytes(s.free_bytes)} / ${formatBytes(s.total_bytes)}`} tone={level === 'ok' ? undefined : 'warning'} />
            <Stat label="Ngưỡng an toàn" value={s.min_free_bytes ? formatBytes(s.min_free_bytes) : 'Tắt'} />
            <Stat label="Video tải lên" value={formatBytes(s.media_bytes)} />
            <Stat label="Bằng chứng camera live" value={formatBytes(s.live_evidence_bytes)} />
            <Stat label="Bản ghi đệm camera" value={formatBytes(s.recording_bytes)} />
          </dl>
          {s.duplicates.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-slate-800">Video tải lên trùng nhau</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {s.duplicates.map((d) => (
                  <li key={d.media_ids[0]} className="flex flex-wrap items-center gap-2">
                    <span className="font-mono">{d.original_name}</span>
                    <Badge tone="warning">{d.copies} bản</Badge>
                    <span className="text-slate-500">dư {formatBytes(d.extra_bytes)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-slate-500">Xóa các bản thừa trong danh sách bên dưới (cần xóa tác vụ của bản đó trước). Từ nay, tải lại đúng file cũ sẽ dùng lại bản đã có.</p>
            </div>
          )}
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-slate-800">Hạn lưu theo camera</h3>
            <ul className="mt-1 space-y-1 text-sm">
              {s.cameras.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-2">
                  <span>{c.name}</span>
                  {c.always_on && <Badge tone="info">24/7</Badge>}
                  <span className="text-slate-500">bằng chứng {formatBytes(c.evidence_bytes)}</span>
                  <span className="text-slate-500">
                    · keyframe {c.keyframe_retention_hours == null ? 'giữ mãi' : `${c.keyframe_retention_hours} giờ`}
                    · track {c.track_retention_days == null ? 'giữ mãi' : `${c.track_retention_days} ngày`}
                  </span>
                  {c.always_on && c.track_retention_days == null && <Badge tone="warning">nên đặt hạn lưu</Badge>}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </Card>
  )
}

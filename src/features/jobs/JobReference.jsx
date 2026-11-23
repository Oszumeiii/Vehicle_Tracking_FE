import { Button, useToast } from '../../ui'

/** A stable reference to the exact run, also usable by the backend operator. */
export function JobReference({ id }) {
  const toast = useToast()
  if (!id) return null
  const copy = async (text, message) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(message)
    } catch {
      toast.error('Không sao chép được. Bạn có thể chọn và sao chép mã tác vụ bên dưới.')
    }
  }
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 bg-white px-4 py-2 md:px-6">
      <span className="min-w-0 text-sm text-slate-600">Mã tác vụ: <code className="select-all break-all text-slate-900">{id}</code></span>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="ghost" onClick={() => copy(id, 'Đã sao chép mã tác vụ.')}>Sao chép mã</Button>
        <Button size="sm" variant="ghost" onClick={() => copy(new URL(`/search?job=${encodeURIComponent(id)}`, window.location.origin).href, 'Đã sao chép liên kết tác vụ.')}>Sao chép liên kết</Button>
      </div>
      <details className="w-full text-sm text-slate-600">
        <summary className="cursor-pointer py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">Theo dõi trên máy backend</summary>
        <p className="py-1">Chạy trong thư mục Vehicle_Tracking_BE để xem tiến độ, log và đường dẫn ảnh của đúng tác vụ này:</p>
        <div className="flex flex-wrap items-center gap-2 pb-2">
          <code className="select-all break-all rounded bg-slate-50 px-2 py-1 text-slate-900">npm run job -- --id {id} --watch</code>
          <Button size="sm" onClick={() => copy(`npm run job -- --id ${id} --watch`, 'Đã sao chép lệnh theo dõi.')}>Sao chép lệnh</Button>
        </div>
      </details>
    </div>
  )
}

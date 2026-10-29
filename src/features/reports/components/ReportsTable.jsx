import { Badge, Button, StatusBadge } from '../../../ui'
import { REVIEW_STATUS } from '../../../lib/labels'

function Reading({ item }) {
  return <div className="flex flex-col items-start gap-1"><span className="text-sm">{item.machineStatusLabel}</span><Badge tone={item.confidenceTone}>{item.confidenceStatus ? item.confidenceLabel : 'Chưa có đánh giá tin cậy'}</Badge></div>
}

export function ReportsTable({ cases = [], selectedCaseId, onSelectCase, onOpenVideoSession, disabled }) {
  return (
    <>
      <div className="grid gap-3 md:hidden">
        {cases.map((item) => <article key={item.rawId} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap justify-between items-center gap-2"><strong className="font-mono text-lg">{item.plate}</strong><StatusBadge map={REVIEW_STATUS} value={item.reviewStatus} /></div>
          <p className="text-sm text-slate-600 break-words">{item.videoSource} · {item.videoTimeFormatted}</p>
          <Reading item={item} />
          <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => onSelectCase(item)} disabled={disabled} aria-label={`Chi tiết ${item.plate}`}>Chi tiết & duyệt</Button><Button onClick={() => onOpenVideoSession?.(item)} disabled={disabled} icon="play_circle">Xem bằng chứng</Button></div>
        </article>)}
      </div>
      <div className="hidden md:block overflow-x-auto bg-white border border-slate-200 rounded-xl">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-600"><tr>
            {['Biển số', 'Nguồn / thời điểm', 'Máy đọc / độ tin cậy', 'Trạng thái duyệt', 'Thao tác'].map((label) => <th key={label} scope="col" className="p-3 font-semibold">{label}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-slate-200">{cases.map((item) => <tr key={item.rawId} className={selectedCaseId === item.id ? 'bg-blue-50' : ''}>
            <td className="p-3"><button type="button" className="font-mono font-bold text-blue-700 underline underline-offset-4 p-1" disabled={disabled} onClick={() => onSelectCase(item)} aria-label={`Chi tiết ${item.plate}`}>{item.plate}</button></td>
            <td className="p-3"><p className="max-w-[200px] truncate" title={item.videoSource}>{item.videoSource}</p><span className="font-mono text-xs text-slate-600">{item.videoTimeFormatted}</span></td>
            <td className="p-3"><Reading item={item} /></td>
            <td className="p-3"><StatusBadge map={REVIEW_STATUS} value={item.reviewStatus} /></td>
            <td className="p-3"><Button variant="secondary" size="sm" disabled={disabled} onClick={() => onOpenVideoSession?.(item)} icon="play_circle">Xem bằng chứng</Button></td>
          </tr>)}</tbody>
        </table>
      </div>
    </>
  )
}
export default ReportsTable

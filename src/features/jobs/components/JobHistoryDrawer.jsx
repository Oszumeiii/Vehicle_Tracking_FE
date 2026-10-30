import React, { useState, useEffect } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { jobService } from '../services/jobService'
import { useModalDialog } from '../../../ui/useModalDialog'
import { ConfirmDialog } from '../../../ui'

export function JobHistoryDrawer({ isOpen, onClose, onSelectJob, currentJobId }) {
  const dialogRef = useModalDialog(isOpen)
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(false)
  const [statusFilter, setStatusFilter] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const [exportingId, setExportingId] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  // Toasts would sit behind this modal dialog: errors of actions are shown inside it.
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [actionError, setActionError] = useState('')

  const fetchJobs = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const data = await jobService.getJobs({
        status: statusFilter || undefined,
        limit: 50,
      })
      setJobs(data.items || [])
    } catch (err) {
      setErrorMsg(err.message || 'Không thể tải danh sách tác vụ.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      fetchJobs()
      const interval = setInterval(fetchJobs, 5000)
      return () => clearInterval(interval)
    }
  }, [isOpen, statusFilter])

  const handleDelete = (jobId, e) => {
    e.stopPropagation()
    setDeleteError('')
    setPendingDelete(jobId)
  }

  const confirmDelete = async () => {
    const jobId = pendingDelete
    setDeletingId(jobId)
    try {
      await jobService.deleteJob(jobId)
      setJobs((prev) => prev.filter((j) => j.id !== jobId))
      setPendingDelete(null)
    } catch (err) {
      setDeleteError(err.message || 'Không thể xóa tác vụ.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleExportCsv = async (jobId, e) => {
    e.stopPropagation()
    setExportingId(jobId)
    setActionError('')
    try {
      await jobService.exportCsv(jobId)
    } catch (err) {
      setActionError(err.message || 'Không thể xuất tệp CSV.')
    } finally {
      setExportingId(null)
    }
  }

  if (!isOpen) return null

  return (
    <dialog ref={dialogRef} aria-label="Nhật ký tác vụ" onCancel={(event) => { event.preventDefault(); onClose() }} className="ui-dialog job-dialog w-full max-w-xl p-0 border-0 bg-white">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 animate-slideInRight">
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <MaterialIcon name="receipt_long" className="text-xl" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Nhật ký tác vụ
              </h2>
              <p className="text-xs text-slate-500">
                Theo dõi tiến trình và mở lại kết quả phân tích.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng nhật ký tác vụ"
            className="min-w-11 min-h-11 p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <MaterialIcon name="close" className="text-lg" />
          </button>
        </div>

        {/* Filter Toolbar */}
        <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-500 font-medium">Lọc:</span>
            {[
              { id: '', label: 'Tất cả' },
              { id: 'running', label: 'Đang chạy' },
              { id: 'succeeded', label: 'Thành công' },
              { id: 'failed', label: 'Thất bại' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                aria-pressed={statusFilter === f.id}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  statusFilter === f.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fetchJobs}
            disabled={loading}
            className="text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium disabled:opacity-50"
            title="Làm mới"
          >
            <MaterialIcon name="refresh" className={`text-sm ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>

        {/* Error banner */}
        {(actionError || errorMsg) && (
          <div role="alert" className="m-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm flex items-center gap-2">
            <MaterialIcon name="error" className="text-sm" />
            <span>{actionError || errorMsg}</span>
          </div>
        )}

        {/* Jobs List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading && jobs.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs">Đang tải danh sách tác vụ...</p>
            </div>
          ) : errorMsg && jobs.length === 0 ? null : jobs.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <MaterialIcon name="work_off" className="text-4xl text-slate-300 block mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-600">Không có tác vụ nào</p>
              <p className="text-xs text-slate-400 mt-1">Chưa có tác vụ nhận diện nào trong bộ lọc này.</p>
            </div>
          ) : (
            jobs.map((job) => {
              const isSelected = job.id === currentJobId
              const statusColor =
                job.status === 'succeeded'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : job.status === 'running'
                  ? 'bg-blue-50 text-blue-700 border-blue-300'
                  : job.status === 'failed'
                  ? 'bg-rose-50 text-rose-700 border-rose-300'
                  : 'bg-amber-50 text-amber-700 border-amber-300'

              const statusIcon =
                job.status === 'succeeded'
                  ? 'check_circle'
                  : job.status === 'running'
                  ? 'autorenew'
                  : job.status === 'failed'
                  ? 'cancel'
                  : 'hourglass_empty'

              const stats = job.statistics || {}

              return (
                <div
                  key={job.id}
                  className={`p-3.5 rounded-xl border transition-all ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-200 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${statusColor}`}
                      >
                        <MaterialIcon
                          name={statusIcon}
                          className={`text-xs ${job.status === 'running' ? 'animate-spin' : ''}`}
                        />
                        <span className="uppercase">{job.status}</span>
                      </span>
                      {job.stage && job.status === 'running' && (
                        <span className="text-[11px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                          Giai đoạn: {job.stage}
                        </span>
                      )}
                      <span className="text-xs font-mono text-slate-400">
                        #{job.id.substring(0, 8)}
                      </span>
                    </div>

                    <span className="text-[11px] text-slate-400 font-mono">
                      {new Date(job.created_at).toLocaleTimeString('vi-VN')}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700 space-y-1 mb-3">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Pipeline:</span>
                      <span className="font-mono font-medium text-slate-900 truncate max-w-[260px]">
                        {job.pipeline_id || 'Mặc định'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Chế độ:</span>
                      <span className="font-semibold text-slate-700">
                        {job.job_kind === 'detect_only' ? 'Chỉ trích xuất (Prepare)' : 'Nhận diện đầy đủ OCR'}
                      </span>
                    </div>
                    {stats.selected_frames !== undefined && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-mono">
                          Frame: {stats.selected_frames}/{stats.decoded_frames || 0}
                        </span>
                        <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-mono">
                          Track xe: {stats.accepted_tracks || 0}
                        </span>
                        {stats.vehicle_groups?.length > 0 && (
                          <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded text-[10px] font-mono font-medium">
                            Gộp xe: {stats.vehicle_groups.length} nhóm
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Job Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-1.5">
                      {job.status === 'succeeded' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onSelectJob && onSelectJob(job)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold transition-all shadow-xs"
                          >
                            <MaterialIcon name="visibility" className="text-xs" />
                            <span>Xem kết quả</span>
                          </button>
                          <button
                            type="button"
                            disabled={exportingId === job.id}
                            onClick={(e) => handleExportCsv(job.id, e)}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors"
                            title="Tải CSV báo cáo"
                          >
                            <MaterialIcon
                              name={exportingId === job.id ? 'progress_activity' : 'download'}
                              className={`text-xs ${exportingId === job.id ? 'animate-spin' : ''}`}
                            />
                            <span>CSV</span>
                          </button>
                        </>
                      )}
                    </div>

                    {(job.status === 'succeeded' || job.status === 'failed') && (
                      <button
                        type="button"
                        disabled={deletingId === job.id}
                        onClick={(e) => handleDelete(job.id, e)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors"
                        title="Xóa tác vụ và bằng chứng"
                        aria-label={`Xóa tác vụ ${job.id.substring(0, 8)}`}
                      >
                        <MaterialIcon
                          name={deletingId === job.id ? 'progress_activity' : 'delete'}
                          className={`text-sm ${deletingId === job.id ? 'animate-spin' : ''}`}
                        />
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Xóa tác vụ"
        message={deleteError || (pendingDelete ? `Xóa tác vụ ${pendingDelete.substring(0, 8)} cùng kết quả của nó?` : '')}
        confirmLabel="Xóa"
        danger
        loading={Boolean(deletingId)}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </dialog>
  )
}

export default JobHistoryDrawer

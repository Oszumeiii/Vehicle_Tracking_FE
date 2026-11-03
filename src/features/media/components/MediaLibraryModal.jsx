import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { replayAsLive } from '../../../api/live.js'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { mediaService } from '../services/mediaService'
import { useModalDialog } from '../../../ui/useModalDialog'
import { ConfirmDialog } from '../../../ui'

export function MediaLibraryModal({ isOpen, onClose, onSelectMedia }) {
  const dialogRef = useModalDialog(isOpen)
  const [mediaList, setMediaList] = useState([])
  const [loading, setLoading] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  // Toasts would sit behind this modal dialog: a failed delete is shown in the confirm dialog.
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [replaying, setReplaying] = useState(null)
  const navigate = useNavigate()
  // Play a video as a live camera (the batch processing of uploads is unchanged).
  const replay = async (item) => {
    setReplaying(item.id)
    setErrorMsg('')
    try {
      const camera = await replayAsLive(item)
      onClose()
      navigate(`/live?camera=${camera.id}`)
    } catch (error) {
      setErrorMsg(error.message || 'Không phát được video như livestream.')
    } finally {
      setReplaying(null)
    }
  }

  const fetchMedia = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const data = await mediaService.getMediaList({ limit: 50 })
      setMediaList(data.items || [])
    } catch (err) {
      setErrorMsg(err.message || 'Không thể tải danh sách media.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      fetchMedia()
    }
  }, [isOpen])

  const handleDelete = (mediaId, e) => {
    e.stopPropagation()
    setDeleteError('')
    setPendingDelete(mediaId)
  }

  const confirmDelete = async () => {
    const mediaId = pendingDelete
    setDeletingId(mediaId)
    try {
      await mediaService.deleteMedia(mediaId)
      setMediaList((prev) => prev.filter((m) => m.id !== mediaId))
      setPendingDelete(null)
    } catch (err) {
      setDeleteError(err.message || 'Không thể xóa tệp (có thể đang có tác vụ tham chiếu).')
    } finally {
      setDeletingId(null)
    }
  }

  if (!isOpen) return null

  return (
    <dialog ref={dialogRef} aria-label="Thư viện video và ảnh" onCancel={(event) => { event.preventDefault(); onClose() }} className="ui-dialog w-[calc(100%-2rem)] max-w-2xl p-0 border-0 rounded-2xl bg-transparent">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[85vh] border border-slate-200">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <MaterialIcon name="perm_media" className="text-xl" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Thư viện video &amp; ảnh
              </h2>
              <p className="text-xs text-slate-500">
                Chọn tệp đã lưu để phân tích nhận diện.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thư viện"
            className="min-w-11 min-h-11 p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <MaterialIcon name="close" className="text-lg" />
          </button>
        </div>

        {/* Error message */}
        {errorMsg && (
          <div role="alert" className="mx-5 mt-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm flex flex-wrap items-center gap-2">
            <MaterialIcon name="error" className="text-sm" />
            <span>{errorMsg}</span>
            <button type="button" onClick={fetchMedia} disabled={loading} className="min-h-11 underline font-semibold">Thử lại</button>
          </div>
        )}

        {/* Media List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {loading ? (
            <div className="py-16 text-center text-slate-400">
              <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs">Đang tải danh sách video &amp; ảnh...</p>
            </div>
          ) : errorMsg ? null : mediaList.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <MaterialIcon name="video_file" className="text-4xl text-slate-300 block mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-600">Thư viện trống</p>
              <p className="text-xs text-slate-400 mt-1">Chưa có tệp video nào được tải lên máy chủ.</p>
            </div>
          ) : (
            mediaList.map((item) => {
              const sizeMB = (item.size_bytes / (1024 * 1024)).toFixed(1)
              const durationSec = item.duration_seconds ? `${Math.round(item.duration_seconds)}s` : ''

              return (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/30 transition-colors flex flex-wrap items-center justify-between gap-3 group"
                >
                  <button type="button" onClick={() => { onSelectMedia(item); onClose() }} title={item.original_name} className="flex flex-1 min-w-0 basis-full sm:basis-auto items-center gap-3 overflow-hidden text-left min-h-11">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0 group-hover:bg-blue-100 group-hover:text-blue-700 transition-colors">
                      <MaterialIcon
                        name={item.media_type === 'video' ? 'videocam' : 'image'}
                        className="text-xl"
                      />
                    </div>
                    <div className="overflow-hidden">
                      <span className="block text-sm font-bold text-slate-900 truncate">
                        {item.original_name}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono mt-0.5">
                        <span className="uppercase font-semibold text-blue-700">
                          {item.media_type}
                        </span>
                        <span>•</span>
                        <span>{sizeMB} MB</span>
                        {durationSec && (
                          <>
                            <span>•</span>
                            <span>{durationSec}</span>
                          </>
                        )}
                        {item.width && item.height && (
                          <>
                            <span>•</span>
                            <span>{item.width}x{item.height}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectMedia(item)
                        onClose()
                      }}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      Chọn
                    </button>
                    {item.media_type === 'video' && (
                      <button
                        type="button"
                        disabled={replaying !== null}
                        onClick={() => replay(item)}
                        className="p-1.5 text-slate-600 hover:text-violet-700 rounded-lg hover:bg-violet-50 border border-slate-200 hover:border-violet-200 transition-colors cursor-pointer flex items-center gap-1 text-xs px-2 disabled:opacity-50"
                        title="Phát video như một camera livestream: nhận diện theo thời gian thực trên trang Camera live"
                      >
                        <MaterialIcon name={replaying === item.id ? 'progress_activity' : 'live_tv'} className={`text-base text-violet-600 ${replaying === item.id ? 'animate-spin' : ''}`} />
                        <span className="hidden sm:inline font-medium">Phát như livestream</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => mediaService.downloadMedia(item.id, item.original_name).catch((error) => setErrorMsg(error.message || 'Không tải được tệp. Vui lòng thử lại.'))}
                      aria-label={`Tải về ${item.original_name}`}
                      className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition-colors cursor-pointer flex items-center gap-1 text-xs px-2"
                      title="Tải tệp media này về máy"
                    >
                      <MaterialIcon name="download" className="text-base text-blue-600" />
                      <span className="hidden sm:inline font-medium">Tải về</span>
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={(e) => handleDelete(item.id, e)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                      title="Xóa tệp media"
                      aria-label={`Xóa ${item.original_name}`}
                    >
                      <MaterialIcon
                        name={deletingId === item.id ? 'progress_activity' : 'delete'}
                        className={`text-base ${deletingId === item.id ? 'animate-spin' : ''}`}
                      />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Xóa tệp"
        message={deleteError || 'Xóa tệp video/ảnh này khỏi máy chủ?'}
        confirmLabel="Xóa"
        danger
        loading={Boolean(deletingId)}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </dialog>
  )
}

export default MediaLibraryModal

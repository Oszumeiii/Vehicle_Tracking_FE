import React, { useState, useEffect } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { mediaService } from '../services/mediaService'

export function MediaLibraryModal({ isOpen, onClose, onSelectMedia }) {
  const [mediaList, setMediaList] = useState([])
  const [loading, setLoading] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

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

  const handleDelete = async (mediaId, e) => {
    e.stopPropagation()
    if (!window.confirm('Bạn có chắc chắn muốn xóa tệp video/ảnh này khỏi máy chủ?')) return
    setDeletingId(mediaId)
    try {
      await mediaService.deleteMedia(mediaId)
      setMediaList((prev) => prev.filter((m) => m.id !== mediaId))
    } catch (err) {
      alert(err.message || 'Không thể xóa tệp (có thể đang có tác vụ tham chiếu).')
    } finally {
      setDeletingId(null)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 select-none animate-fadeIn">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[85vh] border border-slate-200">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <MaterialIcon name="perm_media" className="text-xl" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Thư Viện Nguồn Video / Ảnh (Media Assets)
              </h2>
              <p className="text-xs text-slate-500">
                Chọn video đã lưu trữ trên máy chủ NestJS để phân tích nhận diện
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <MaterialIcon name="close" className="text-lg" />
          </button>
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="mx-5 mt-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs flex items-center gap-2">
            <MaterialIcon name="error" className="text-sm" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Media List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {loading ? (
            <div className="py-16 text-center text-slate-400">
              <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs">Đang tải danh sách video &amp; ảnh...</p>
            </div>
          ) : mediaList.length === 0 ? (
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
                  onClick={() => {
                    onSelectMedia(item)
                    onClose()
                  }}
                  className="p-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/30 transition-all cursor-pointer flex items-center justify-between gap-4 group"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0 group-hover:bg-blue-100 group-hover:text-blue-700 transition-colors">
                      <MaterialIcon
                        name={item.media_type === 'video' ? 'videocam' : 'image'}
                        className="text-xl"
                      />
                    </div>
                    <div className="overflow-hidden">
                      <h4 className="text-xs font-bold text-slate-900 truncate">
                        {item.original_name}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono mt-0.5">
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
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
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
                    <button
                      type="button"
                      onClick={() => mediaService.downloadMedia(item.id, item.original_name)}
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
    </div>
  )
}

export default MediaLibraryModal

import { useState } from 'react'
import { MaterialIcon } from '../../components/common/MaterialIcon'
import { Button, FileButton, cx } from '../../ui'

export const VIDEO_ACCEPT = 'video/mp4,video/x-matroska,video/avi,video/quicktime,.mp4,.mkv,.avi,.mov'

/** First screen: drop a video, pick a file, or open one already uploaded. */
export function EmptyStage({ onFile, onOpenLibrary }) {
  const [over, setOver] = useState(false)
  return (
    <div className="flex flex-1 items-center justify-center bg-slate-50 p-6">
      <div
        onDragOver={(event) => { event.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          const file = event.dataTransfer.files?.[0]
          if (file) onFile(file)
        }}
        className={cx(
          'flex w-full max-w-xl flex-col items-center gap-3 rounded-lg border-2 border-dashed bg-white px-6 py-12 text-center transition-colors',
          over ? 'border-blue-600 bg-blue-50/50' : 'border-slate-300',
        )}
      >
        <MaterialIcon name="upload" className="text-[20px] text-slate-500" />
        <div>
          <p className="text-lg font-semibold text-slate-900">Kéo thả video vào đây</p>
          <p className="mt-1 text-sm text-slate-500">MP4, MKV, AVI hoặc MOV. Video được tải lên rồi phân tích biển số tự động.</p>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <FileButton variant="primary" icon="upload_file" accept={VIDEO_ACCEPT} onFile={onFile}>Chọn tệp video</FileButton>
          <Button icon="folder_open" onClick={onOpenLibrary}>Chọn video đã tải lên</Button>
        </div>
      </div>
    </div>
  )
}

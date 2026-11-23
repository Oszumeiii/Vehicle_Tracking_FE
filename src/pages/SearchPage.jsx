import { useCallback, useRef, useState } from 'react'
import { useVideoSearch } from '../features/video-search/useVideoSearch'
import { EmptyStage, VIDEO_ACCEPT } from '../features/video-search/EmptyStage'
import { ProcessingPanel } from '../features/video-search/ProcessingPanel'
import { EvidenceViewer } from '../features/video-search/EvidenceViewer'
import { PlayerBar } from '../features/video-search/PlayerBar'
import { MatchList } from '../features/video-search/MatchList'
import { MediaList } from '../features/media/MediaList'
import { JobList } from '../features/jobs/JobList'
import { JobReference } from '../features/jobs/JobReference'
import { ReviewPanel } from '../features/results/ReviewPanel'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { truncateMiddle } from '../lib/format'
import { Button, Drawer, FileButton, Menu, Modal, PlateBadge, PlateInput, SegmentedControl, Select, usePageTitle, useShortcut, useToast } from '../ui'

/** Tra cứu video: pick or upload a video, find plates in it, play each appearance and review it. */
export function SearchPage({ initialSession, onSessionConsumed, onJobSelected }) {
  usePageTitle('Tra cứu video')
  const toast = useToast()
  const { videoRef, ...s } = useVideoSearch({ toast, initialSession, onSessionConsumed, onJobSelected })
  const [drawer, setDrawer] = useState(null) // 'library' | 'jobs'
  const [reviewing, setReviewing] = useState(null)
  const [view, setView] = useState('video')
  const plateRef = useRef(null)

  const hasVideo = Boolean(s.source.url)
  const busy = s.phase === 'uploading' || s.phase === 'processing'
  const searched = Boolean(s.targetPlate.trim())
  const viewMode = view !== 'video' && s.active ? view : 'video'

  useShortcut('/', useCallback(() => plateRef.current?.focus(), []))
  useShortcut(' ', useCallback(() => { if (hasVideo && viewMode === 'video') s.controls.toggle(); else return false }, [hasVideo, viewMode, s.controls]))
  useShortcut('ArrowLeft', useCallback(() => { if (hasVideo) s.controls.skip(-5); else return false }, [hasVideo, s.controls]))
  useShortcut('ArrowRight', useCallback(() => { if (hasVideo) s.controls.skip(5); else return false }, [hasVideo, s.controls]))
  useShortcut('n', useCallback(() => s.controls.next(), [s.controls]))

  const sourceMenu = [
    { label: 'Tải video khác lên', icon: 'upload_file', onClick: () => document.getElementById('search-file')?.click() },
    { label: 'Chọn video đã tải lên', icon: 'folder_open', onClick: () => setDrawer('library') },
    { label: 'Lịch sử tác vụ', icon: 'history', onClick: () => setDrawer('jobs') },
  ]

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <form
        role="search"
        aria-label="Tra cứu video"
        onSubmit={(event) => { event.preventDefault(); if (!s.scanning && !busy) s.search() }}
        className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 bg-white px-4 py-3 md:px-6"
      >
        <h1 className="sr-only">Tra cứu video</h1>
        <input id="search-file" type="file" accept={VIDEO_ACCEPT} className="sr-only" tabIndex={-1} onChange={(event) => { const file = event.target.files?.[0]; if (file) s.upload(file); event.target.value = '' }} />

        <div className="flex min-w-0 items-center gap-2 sm:max-w-[40%]">
          {hasVideo ? (
            <>
              <MaterialIcon name="video_file" className="text-[16px] text-slate-500" />
              <span className="truncate text-base font-medium text-slate-900" title={s.source.name}>{truncateMiddle(s.source.name, 44)}</span>
              <Menu label="Đổi video" items={sourceMenu} button={(props) => (
                <Button size="sm" variant="ghost" iconRight="expand_more" disabled={busy} onClick={props.toggle} aria-expanded={props['aria-expanded']} aria-haspopup="menu" aria-controls={props['aria-controls']}>Đổi</Button>
              )} />
            </>
          ) : (
            <>
              <FileButton size="sm" variant="primary" icon="upload_file" accept={VIDEO_ACCEPT} onFile={s.upload}>Tải video lên</FileButton>
              <Button size="sm" icon="folder_open" onClick={() => setDrawer('library')}>Thư viện</Button>
            </>
          )}
        </div>

        <div className="order-last flex min-w-0 basis-full items-center gap-2 sm:order-none sm:min-w-[22rem] sm:flex-1 sm:basis-auto">
          <label htmlFor="search-plate" className="sr-only">Biển số cần tìm</label>
          <PlateInput id="search-plate" ref={plateRef} value={s.targetPlate} onChange={s.setTargetPlate} placeholder="Biển số cần tìm  ( / )" className="min-w-0" />
          <Button type="submit" variant="primary" icon="search" loading={s.scanning} disabled={busy}>Tìm</Button>
        </div>

        <div className="flex items-center gap-2">
          {s.pipelines.length > 1 && (
            <Select aria-label="Chế độ phân tích" title="Áp dụng cho lần phân tích tiếp theo" value={s.pipelineId} onChange={(event) => s.setPipelineId(event.target.value)} className="w-auto max-w-[14rem]" disabled={busy}>
              {s.pipelines.map((pipeline) => (
                <option key={pipeline.id} value={pipeline.id} disabled={!pipeline.ready}>
                  {pipeline.name || (pipeline.task === 'recognize' ? 'Nhận diện đầy đủ' : 'Chỉ phát hiện xe')}{pipeline.ready ? '' : ' (chưa sẵn sàng)'}
                </option>
              ))}
            </Select>
          )}
          <Button icon="history" onClick={() => setDrawer('jobs')}>Tác vụ</Button>
        </div>
      </form>

      {s.phase !== 'uploading' && s.job?.id === s.jobId && <JobReference id={s.jobId} />}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <section aria-label="Video" className="flex min-h-[360px] min-w-0 flex-1 flex-col lg:min-h-0">
          {busy || s.phase === 'failed' ? (
            <ProcessingPanel job={s.job} uploading={s.phase === 'uploading'} fileName={s.source.name} />
          ) : !hasVideo ? (
            <EmptyStage onFile={s.upload} onOpenLibrary={() => setDrawer('library')} />
          ) : (
            <>
              <div data-player className="relative flex min-h-0 flex-1 flex-col bg-slate-950">
                <video
                  ref={videoRef}
                  src={s.source.url}
                  playsInline
                  preload="auto"
                  onClick={s.controls.toggle}
                  {...s.videoEvents}
                  className={viewMode === 'video' ? 'min-h-0 w-full flex-1 cursor-pointer object-contain' : 'hidden'}
                />
                {viewMode !== 'video' && <EvidenceViewer key={`${s.active?.id}:${viewMode}`} mode={viewMode} segment={s.active} />}
                {s.active && viewMode === 'video' && (
                  <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-md bg-slate-900/80 px-2 py-1 text-sm text-white">
                    <PlateBadge plate={s.active.plate} size="sm" className="border-transparent" />
                    <span className="font-mono text-slate-300">lượt {s.shown.findIndex((x) => x.id === s.active.id) + 1}</span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2">
                <SegmentedControl
                  size="sm"
                  label="Chế độ xem"
                  value={viewMode}
                  onChange={(value) => { if (value !== 'video') videoRef.current?.pause(); setView(value) }}
                  options={[
                    { value: 'video', label: 'Video', icon: 'videocam' },
                    { value: 'scene', label: 'Ảnh toàn cảnh', icon: 'image', hint: s.active ? undefined : 'Chọn một lượt xe để xem ảnh' },
                    { value: 'crop', label: 'Ảnh biển số', icon: 'crop_original', hint: s.active ? undefined : 'Chọn một lượt xe để xem ảnh' },
                  ]}
                />
                {s.phase === 'empty' && <span className="text-sm text-slate-500">Không tìm thấy biển số nào trong video này.</span>}
              </div>
              {viewMode === 'video' && <PlayerBar player={s.player} controls={s.controls} segments={s.shown} activeId={s.active?.id} onSelect={(segment) => s.select(segment)} />}
            </>
          )}
        </section>

        {hasVideo && !busy && (s.phase === 'ready' || s.phase === 'empty') && (
          <MatchList
            segments={s.shown}
            total={s.segments.length}
            activeId={s.active?.id}
            onSelect={(segment) => { setView('video'); s.select(segment) }}
            onReview={setReviewing}
            topK={s.topK}
            onTopKChange={s.setTopK}
            searched={searched}
          />
        )}
      </div>

      <Drawer open={drawer === 'library'} onClose={() => setDrawer(null)} title="Chọn video đã tải lên" description='Chọn "Phân tích" để nhận diện biển số trong video đó.' width="lg">
        <MediaList onSelect={(item) => { setDrawer(null); s.analyzeMedia(item) }} onNavigate={() => setDrawer(null)} />
      </Drawer>
      <Drawer open={drawer === 'jobs'} onClose={() => setDrawer(null)} title="Lịch sử tác vụ" description="Theo dõi tác vụ đang chạy hoặc mở lại kết quả của từng lần phân tích." width="lg">
        <JobList currentJobId={s.jobId} onOpen={(job) => { setDrawer(null); s.openJob(job) }} />
      </Drawer>
      <Modal
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title={reviewing?.plate ? `Duyệt biển ${reviewing.plate}` : 'Nhập biển số'}
        description="Đối chiếu với ảnh trước khi lưu."
      >
        {reviewing && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-2">
              {[reviewing.cropImage, reviewing.frameImage].map((src, index) => src && (
                <img key={src} src={src} alt={index ? 'Toàn cảnh' : 'Biển số'} className="aspect-video w-full rounded-md bg-slate-900 object-contain" />
              ))}
            </div>
            <ReviewPanel
              item={reviewing}
              onSaved={(change) => { s.applyReview(reviewing.id, change); setReviewing(null) }}
              onConflict={() => { setReviewing(null); if (s.jobId) s.openJob({ id: s.jobId, status: 'succeeded', media_id: s.source.mediaId, media_original_name: s.source.name }, { focusId: reviewing.rawId }) }}
            />
          </div>
        )}
      </Modal>
    </div>
  )
}

export default SearchPage

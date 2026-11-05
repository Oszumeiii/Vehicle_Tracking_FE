import { useEffect, useState } from 'react'
import { createCamera, createDemoCamera, createMediaCamera, createRtspCamera, listDemoVideos, listVideos } from '../../api/live.js'
import { LocationEditor } from '../../components/LocationEditor.jsx'
import { locationBody } from '../../lib/journey.js'
import { truncateMiddle } from '../../lib/format'
import { Button, Checkbox, Field, Input, Modal, SegmentedControl, Select } from '../../ui'

const YOUTUBE = /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i
const RTSP = /^rtsps?:\/\/.+/i

/** New camera: YouTube Live, an IP camera (RTSP), an uploaded video replayed as live, or a demo file. */
export function AddCameraModal({ open, onClose, onCreated, cameras }) {
  const [kind, setKind] = useState('youtube')
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState('')
  const [loop, setLoop] = useState(false)
  const [location, setLocation] = useState(null)
  const [placing, setPlacing] = useState(false)
  const [touched, setTouched] = useState({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [uploads, setUploads] = useState([])
  const [demos, setDemos] = useState([])

  useEffect(() => {
    if (!open) return
    listVideos().then(setUploads).catch(() => setUploads([]))
    listDemoVideos().then((items) => setDemos(items || [])).catch(() => setDemos([]))
  }, [open])

  const reset = () => { setKind('youtube'); setName(''); setUrl(''); setFile(''); setLoop(false); setLocation(null); setPlacing(false); setTouched({}); setError('') }
  const close = () => { reset(); onClose() }

  const errors = {
    name: !name.trim() ? 'Đặt tên để phân biệt camera, VD: "Cổng chính".' : '',
    url: kind === 'youtube' && !YOUTUBE.test(url.trim()) ? 'Dán liên kết YouTube dạng https://www.youtube.com/watch?v=…'
      : kind === 'rtsp' && !RTSP.test(url.trim()) ? 'Địa chỉ phải bắt đầu bằng rtsp:// hoặc rtsps://' : '',
    file: (kind === 'media' || kind === 'demo') && !file ? 'Chọn một video.' : '',
  }

  const submit = async (event) => {
    event.preventDefault()
    setTouched({ name: true, url: true, file: true })
    if (Object.values(errors).some(Boolean)) return
    setSaving(true)
    setError('')
    try {
      const where = locationBody(location)
      const created = kind === 'rtsp' ? await createRtspCamera(name.trim(), url.trim(), where)
        : kind === 'media' ? await createMediaCamera(name.trim(), file, loop, where || undefined)
        : kind === 'demo' ? await createDemoCamera(name.trim(), file, where)
        : await createCamera(name.trim(), url.trim(), where)
      onCreated(created)
      reset()
    } catch (createError) {
      setError(createError.message)
    } finally {
      setSaving(false)
    }
  }

  const kinds = [
    { value: 'youtube', label: 'YouTube Live' },
    { value: 'rtsp', label: 'Camera IP' },
    { value: 'media', label: 'Video đã tải lên' },
    ...(demos.length ? [{ value: 'demo', label: 'Video demo' }] : []),
  ]

  return (
    <Modal
      open={open}
      onClose={close}
      size="lg"
      title="Thêm camera"
      description="Camera mới xuất hiện trong danh sách bên trái. Bấm Bật phiên để bắt đầu nhận diện."
      footer={<><Button onClick={close}>Huỷ</Button><Button type="submit" form="camera-form" variant="primary" icon="add" loading={saving}>Thêm camera</Button></>}
    >
      <form id="camera-form" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Tên camera" required error={touched.name && errors.name}>
          {(props) => <Input {...props} value={name} onChange={(event) => setName(event.target.value)} onBlur={() => setTouched((t) => ({ ...t, name: true }))} maxLength={120} placeholder="VD: Ngã tư Av. Brasil" />}
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">Nguồn</span>
          <SegmentedControl label="Nguồn camera" options={kinds} value={kind} onChange={(value) => { setKind(value); setUrl(''); setFile(''); setTouched((t) => ({ ...t, url: false, file: false })) }} className="self-start" />
        </div>
        {kind === 'youtube' && (
          <Field label="Liên kết YouTube Live" required error={touched.url && errors.url} hint="Phải là một buổi phát trực tiếp đang diễn ra.">
            {(props) => <Input {...props} type="url" value={url} onChange={(event) => setUrl(event.target.value)} onBlur={() => setTouched((t) => ({ ...t, url: true }))} placeholder="https://www.youtube.com/watch?v=…" />}
          </Field>
        )}
        {kind === 'rtsp' && (
          <Field label="Địa chỉ RTSP" required error={touched.url && errors.url} hint="Mật khẩu trong địa chỉ chỉ lưu ở máy chủ, không gửi về trình duyệt.">
            {(props) => <Input {...props} autoComplete="off" value={url} onChange={(event) => setUrl(event.target.value)} onBlur={() => setTouched((t) => ({ ...t, url: true }))} placeholder="rtsp://user:mật-khẩu@192.168.1.10:554/stream" />}
          </Field>
        )}
        {(kind === 'media' || kind === 'demo') && (
          <Field label={kind === 'media' ? 'Video' : 'Video demo'} required error={touched.file && errors.file} hint={kind === 'media' ? 'Phát theo tốc độ thật, qua đúng quy trình nhận diện của camera live.' : 'Phát lại lặp vòng như một luồng thật.'}>
            {(props) => (
              <Select {...props} value={file} onChange={(event) => setFile(event.target.value)}>
                <option value="">{kind === 'media' && !uploads.length ? 'Chưa có video nào được tải lên' : 'Chọn video…'}</option>
                {(kind === 'media' ? uploads.map((video) => [video.id, video.original_name]) : demos.map((video) => [video.path, video.path])).map(([value, label]) => (
                  <option key={value} value={value}>{truncateMiddle(label, 60)}</option>
                ))}
              </Select>
            )}
          </Field>
        )}
        {kind === 'media' && <Checkbox label="Phát lặp lại (bỏ chọn: phát một lần rồi phiên tự dừng)" checked={loop} onChange={(event) => setLoop(event.target.checked)} />}

        <div className="border-t border-slate-100 pt-3">
          {placing ? (
            <LocationEditor cameras={cameras} height={240} onChange={setLocation} value={location} />
          ) : (
            <Button size="sm" variant="ghost" icon="location" onClick={() => setPlacing(true)}>Đặt vị trí trên bản đồ (không bắt buộc)</Button>
          )}
          <p className="mt-1 text-sm text-slate-500">Vị trí dùng để vẽ đường đi của xe ở trang Hành trình. Có thể đặt sau.</p>
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </form>
    </Modal>
  )
}

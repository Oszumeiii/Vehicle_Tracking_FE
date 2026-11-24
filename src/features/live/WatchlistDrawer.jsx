import { useCallback, useEffect, useState } from 'react'
import { addWatch, listWatchlist, removeWatch, updateWatch } from '../../api/live.js'
import { PRIORITY_TONE, WATCH_PRIORITIES, WATCH_REASONS, dateInput, entryChanges, entryForm, expiryText, newEntry } from '../../lib/watchlist.js'
import { Badge, Button, Checkbox, Drawer, EmptyState, Field, Input, Notice, PlateBadge, PlateInput, Select, SkeletonList, cx, useToast } from '../../ui'
import { useAuth } from '../auth/hooks/useAuth'

const EMPTY = entryForm(null)

/**
 * Plates to be alerted about: why (reason), how urgent (priority), until when (expiry);
 * administrators can share an entry with everyone who sees the camera.
 */
export function WatchlistDrawer({ open, onClose, onCount }) {
  const toast = useToast()
  const { user } = useAuth()
  const canShare = user?.role === 'admin'
  const [items, setItems] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [today] = useState(() => dateInput(Date.now()))
  const refresh = useCallback(
    () => listWatchlist()
      .then((list) => { setItems(list); onCount?.(list.filter((item) => !item.expired).length) })
      .catch((loadError) => setError(loadError.message)),
    [onCount],
  )
  useEffect(() => { refresh() }, [refresh])
  const set = (changes) => setForm((current) => ({ ...current, ...changes }))
  const reset = () => { setForm(EMPTY); setEditing(null); setError('') }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      if (editing) {
        const changes = entryChanges(editing, form, { canShare })
        if (Object.keys(changes).length) {
          setSaving(true)
          await updateWatch(editing.id, changes)
          toast.success(`Đã lưu ${editing.plate}.`)
        }
      } else {
        const plate = form.plate.replace(/[^A-Za-z0-9]/g, '')
        if (!plate) { setError('Nhập biển số cần theo dõi.'); return }
        setSaving(true)
        await addWatch(newEntry({ ...form, plate }, { canShare }))
        toast.success(`Đã theo dõi ${plate}.`)
      }
      reset()
      refresh()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }
  const edit = (item) => { setEditing(item); setForm(entryForm(item)); setError('') }
  const remove = async (item) => {
    try {
      await removeWatch(item.id)
      toast.success(`Đã bỏ theo dõi ${item.plate}.`)
      if (editing?.id === item.id) reset()
      refresh()
    } catch (removeError) {
      toast.error(removeError)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Danh sách theo dõi"
      description="Biển trong danh sách xuất hiện trên camera (khớp hoặc lệch 1 ký tự) sẽ báo ngay trên trang này và gửi tới các kênh trong Quản lý → Cài đặt (Telegram, webhook)."
    >
      <form onSubmit={submit} className="mb-5 flex flex-col gap-3 rounded-lg border border-slate-200 p-3">
        <Field label="Biển số" error={error} hint={editing ? 'Muốn đổi biển số, hãy bỏ theo dõi rồi thêm lại.' : undefined}>
          {(props) => <PlateInput {...props} icon={null} maxLength={16} value={form.plate} disabled={Boolean(editing)} onChange={(plate) => set({ plate })} placeholder="VD: ABC1D23" />}
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Lý do">
            {(props) => (
              <Select {...props} value={form.reason} onChange={(event) => set({ reason: event.target.value })}>
                {Object.entries(WATCH_REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Mức ưu tiên">
            {(props) => (
              <Select {...props} value={form.priority} onChange={(event) => set({ priority: event.target.value })}>
                {Object.entries(WATCH_PRIORITIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </Select>
            )}
          </Field>
        </div>
        <Field label="Hết hạn" hint="Để trống: theo dõi tới khi bỏ. Sau ngày này biển không còn báo.">
          {(props) => <Input {...props} type="date" min={today} value={form.expires} onChange={(event) => set({ expires: event.target.value })} />}
        </Field>
        <Field label="Ghi chú" hint="Không bắt buộc, VD: xe cần tìm theo yêu cầu số 12.">
          {(props) => <Input {...props} maxLength={500} value={form.note} onChange={(event) => set({ note: event.target.value })} />}
        </Field>
        {canShare && (
          <div>
            <Checkbox label="Dùng chung cho cả đơn vị" checked={form.shared} onChange={(event) => set({ shared: event.target.checked })} />
            <p className="ml-6 text-sm text-slate-500">Mọi người xem được camera đều nhận cảnh báo của biển này.</p>
          </div>
        )}
        <div className="flex justify-end gap-2">
          {editing && <Button type="button" variant="ghost" onClick={reset}>Hủy</Button>}
          <Button type="submit" variant="primary" icon={editing ? 'check' : 'bell'} loading={saving}>{editing ? 'Lưu' : 'Theo dõi'}</Button>
        </div>
      </form>
      {items === null ? <SkeletonList rows={3} /> : !items.length ? (
        <EmptyState compact icon="bell" title="Chưa theo dõi biển nào" />
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {items.map((item) => (
            <li key={item.id} className={cx('flex flex-col gap-1.5 px-3 py-2.5', item.expired && 'opacity-60', editing?.id === item.id && 'bg-blue-50')}>
              <div className="flex flex-wrap items-center gap-2">
                <PlateBadge plate={item.plate} size="sm" />
                <Badge tone={PRIORITY_TONE[item.priority] || 'neutral'}>{WATCH_PRIORITIES[item.priority] || item.priority}</Badge>
                {item.reason && item.reason !== 'other' && <Badge>{WATCH_REASONS[item.reason] || item.reason}</Badge>}
                {item.shared && <Badge tone="info">Dùng chung</Badge>}
                {item.can_edit && (
                  <span className="ml-auto flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => edit(item)}>Sửa</Button>
                    <Button size="sm" variant="ghost" onClick={() => remove(item)}>Bỏ theo dõi</Button>
                  </span>
                )}
              </div>
              <p className="min-w-0 break-words text-sm text-slate-500">
                {[expiryText(item), item.shared && item.owner_name ? `do ${item.owner_name} thêm` : null, item.note].filter(Boolean).join(' · ')}
              </p>
            </li>
          ))}
        </ul>
      )}
      {error && items && !form.plate && <Notice tone="danger" className="mt-3">{error}</Notice>}
    </Drawer>
  )
}

export default WatchlistDrawer

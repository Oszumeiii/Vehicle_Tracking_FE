import { useState } from 'react'
import { Button, Field, PlateInput, Textarea, useShortcut, useToast } from '../../ui'
import { cleanPlateInput } from '../../lib/plate'
import { percent } from '../../lib/plateMatch'
import { reportService } from '../reports/services/reportService'

/**
 * Confirm / correct / mark unreadable / reject one result.
 * item: { rawId, plate, revision, reviewStatus }. onSaved({ action, text, revision }) after success;
 * onConflict() when someone else reviewed it first (caller reloads).
 * alternatives: the model's other readings [{ text, probability }], each saved as a correction in
 * one click; with `shortcuts` keys 1-4 pick them (quick review).
 */
export function ReviewPanel({ item, onSaved, onConflict, autoFocusEdit = false, alternatives = [], shortcuts = false }) {
  const toast = useToast()
  const [editing, setEditing] = useState(autoFocusEdit || !item.plate)
  const [corrected, setCorrected] = useState(item.plate || '')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(null)
  const [error, setError] = useState('')

  const review = async (action, done, text) => {
    setSaving(action)
    setError('')
    try {
      const saved = await reportService.reviewCase(item.rawId, { action, correctedText: text, note: note.trim() || undefined, expectedRevision: item.revision ?? 0 })
      toast.success(done)
      setEditing(false)
      onSaved?.({ action, text, revision: saved?.revision ?? (item.revision ?? 0) + 1 })
    } catch (err) {
      if (err.status === 409) {
        setError('Kết quả vừa được người khác duyệt. Đã tải lại dữ liệu mới nhất, hãy kiểm tra rồi duyệt lại.')
        onConflict?.()
      } else setError(err.message || 'Không lưu được kết quả duyệt.')
    } finally {
      setSaving(null)
    }
  }

  const pick = (reading) => review('correct', `Đã sửa biển số thành ${reading.text}.`, reading.text)
  const key = (index) => () => (saving || !alternatives[index] ? false : pick(alternatives[index]))
  const keys = shortcuts && !editing
  useShortcut('1', key(0), keys && alternatives.length > 0)
  useShortcut('2', key(1), keys && alternatives.length > 1)
  useShortcut('3', key(2), keys && alternatives.length > 2)
  useShortcut('4', key(3), keys && alternatives.length > 3)

  const submitCorrection = (event) => {
    event.preventDefault()
    const text = cleanPlateInput(corrected)
    if (!text) { setError('Nhập biển số đúng trước khi lưu.'); return }
    review('correct', `Đã sửa biển số thành ${text}.`, text)
  }

  const noteField = (
    <Field label="Ghi chú" hint="Không bắt buộc.">
      {(props) => <Textarea {...props} rows={2} value={note} onChange={(event) => setNote(event.target.value)} maxLength={2000} />}
    </Field>
  )

  if (editing) {
    return (
      <form onSubmit={submitCorrection} className="flex flex-col gap-3">
        <Field label="Biển số đúng" required error={error && !cleanPlateInput(corrected) ? error : undefined} hint="Chỉ chữ và số; dấu cách, gạch và chấm được bỏ khi lưu.">
          {(props) => <PlateInput {...props} icon={null} data-autofocus value={corrected} onChange={setCorrected} placeholder="VD: ABC1D23" />}
        </Field>
        {noteField}
        {error && cleanPlateInput(corrected) && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {item.plate && <Button onClick={() => { setEditing(false); setError('') }}>Huỷ</Button>}
          {!item.plate && <Button variant="ghost" loading={saving === 'unreadable'} onClick={() => review('unreadable', 'Đã đánh dấu không đọc được.')}>Không đọc được</Button>}
          <Button type="submit" variant="primary" icon="save" loading={saving === 'correct'}>Lưu biển số</Button>
        </div>
      </form>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" icon="check" loading={saving === 'confirm'} disabled={Boolean(saving)} onClick={() => review('confirm', `Đã xác nhận ${item.plate}.`)}>Xác nhận {item.plate}</Button>
        <Button icon="edit" disabled={Boolean(saving)} onClick={() => { setEditing(true); setError('') }}>Sửa biển số</Button>
        <Button icon="visibility_off" loading={saving === 'unreadable'} disabled={Boolean(saving)} onClick={() => review('unreadable', 'Đã đánh dấu không đọc được.')}>Không đọc được</Button>
        <Button variant="danger-ghost" icon="block" loading={saving === 'reject'} disabled={Boolean(saving)} onClick={() => review('reject', 'Đã loại bỏ kết quả.')}>Loại bỏ</Button>
      </div>
      {alternatives.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-sm text-slate-600">Model cũng cân nhắc{shortcuts ? ' (phím 1–4)' : ''}; bấm để sửa thành:</p>
          <div className="flex flex-wrap gap-2">
            {alternatives.map((reading, index) => (
              <Button
                key={reading.text}
                size="sm"
                disabled={Boolean(saving)}
                onClick={() => pick(reading)}
                title={`Sửa biển số thành ${reading.text} (model cân nhắc ${percent(reading.probability)})`}
              >
                {shortcuts && <kbd className="mr-1 rounded border border-slate-300 px-1 text-xs text-slate-500">{index + 1}</kbd>}
                <span className="font-mono">{reading.text}</span>
                <span className="ml-1 text-slate-500 tabular">{percent(reading.probability)}</span>
              </Button>
            ))}
          </div>
        </div>
      )}
      {noteField}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  )
}

export default ReviewPanel

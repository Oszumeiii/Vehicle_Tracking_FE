import { useCallback, useEffect, useState } from 'react'
import { addWebhook, linkTelegram, listChannels, listDeliveries, removeChannel, testChannel, updateChannel } from '../../api/notifications.js'
import { DELIVERY_STATUS, MIN_PRIORITY_OPTIONS, channelName, deliveryChannel, deliveryError } from '../../lib/notifications.js'
import { formatClock, formatDateTime } from '../../lib/format'
import { Badge, Button, Card, Checkbox, ConfirmDialog, EmptyState, ErrorState, Field, Input, Notice, Select, SkeletonList, useToast } from '../../ui'

const NEW_WEBHOOK = { target: '', label: '', min_priority: 'low' }

/** Copy text, falling back to selecting it when the clipboard is unavailable. */
async function copy(text, toast) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Đã chép.')
  } catch {
    toast.error('Trình duyệt chặn chép tự động; hãy chọn và chép thủ công.')
  }
}

/**
 * Where this user's watchlist alerts go besides the live page: Telegram chats (linked
 * through the bot) and, for administrators, webhooks other systems receive.
 */
export function NotificationsCard() {
  const toast = useToast()
  const [data, setData] = useState(null)
  const [deliveries, setDeliveries] = useState([])
  const [loadError, setLoadError] = useState(null)
  const [link, setLink] = useState(null)
  const [webhook, setWebhook] = useState(NEW_WEBHOOK)
  const [webhookError, setWebhookError] = useState('')
  const [secret, setSecret] = useState(null)
  const [busy, setBusy] = useState('')
  const [removing, setRemoving] = useState(null)

  const load = useCallback(
    () => Promise.all([listChannels(), listDeliveries(10)])
      .then(([channels, recent]) => {
        setData(channels)
        setDeliveries(recent)
        setLoadError(null)
        return channels
      })
      .catch((error) => {
        setLoadError(error)
        return null
      }),
    [],
  )
  useEffect(() => { load() }, [load])

  // While a Telegram link is open, look every 3 s for the chat it adds (or turns back on).
  useEffect(() => {
    if (!link) return undefined
    const timer = setInterval(async () => {
      if (Date.now() > new Date(link.expires_at).getTime()) {
        setLink(null)
        toast.error('Liên kết Telegram đã hết hạn. Bấm "Kết nối Telegram" để tạo liên kết mới.')
        return
      }
      const channels = await load()
      const linked = channels?.items.find((item) => item.kind === 'telegram' && item.enabled && link.known[item.id] !== true)
      if (linked) {
        setLink(null)
        toast.success(`Đã kết nối ${channelName(linked)}.`)
      }
    }, 3000)
    return () => clearInterval(timer)
  }, [link, load, toast])

  const connect = async () => {
    setBusy('link')
    try {
      const created = await linkTelegram()
      const known = Object.fromEntries((data?.items || []).map((item) => [item.id, item.enabled]))
      setLink({ ...created, known })
    } catch (error) {
      toast.error(error)
    } finally {
      setBusy('')
    }
  }

  const add = async (event) => {
    event.preventDefault()
    if (!webhook.target.trim()) { setWebhookError('Nhập địa chỉ https nhận cảnh báo.'); return }
    setBusy('webhook')
    setWebhookError('')
    try {
      const created = await addWebhook({ target: webhook.target.trim(), label: webhook.label.trim(), min_priority: webhook.min_priority })
      setSecret({ name: channelName(created), value: created.secret })
      setWebhook(NEW_WEBHOOK)
      await load()
    } catch (error) {
      setWebhookError(error.message)
    } finally {
      setBusy('')
    }
  }

  const change = async (channel, changes) => {
    setBusy(channel.id)
    try {
      await updateChannel(channel.id, changes)
      await load()
    } catch (error) {
      toast.error(error)
    } finally {
      setBusy('')
    }
  }

  const test = async (channel) => {
    setBusy(channel.id)
    try {
      const result = await testChannel(channel.id)
      if (result.ok) toast.success(`Đã gửi tin thử tới ${channelName(channel)}.`)
      else toast.error(`Không gửi được tới ${channelName(channel)}: ${deliveryError(result.error)}.`)
      await load()
    } catch (error) {
      toast.error(error)
    } finally {
      setBusy('')
    }
  }

  const remove = async () => {
    const channel = removing
    setBusy(channel.id)
    try {
      await removeChannel(channel.id)
      toast.success(`Đã xóa ${channelName(channel)}.`)
      setRemoving(null)
      await load()
    } catch (error) {
      toast.error(error)
    } finally {
      setBusy('')
    }
  }

  return (
    <Card
      title="Nhận cảnh báo ngoài trang web"
      description="Khi biển trong danh sách theo dõi xuất hiện, hệ thống gửi tin (biển số, camera, thời gian, ảnh) tới các kênh dưới đây, kể cả khi không ai mở trang Camera live."
    >
      {loadError ? <ErrorState compact error={loadError} onRetry={load} /> : !data ? <SkeletonList rows={2} /> : (
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-2">
            <h3 className="text-base font-medium text-slate-900">Telegram</h3>
            {data.telegram.configured ? (
              <>
                <p className="text-sm text-slate-500">Bấm nút, mở liên kết rồi bấm Start trong Telegram: cuộc trò chuyện đó sẽ nhận cảnh báo của bạn. Gửi /stop cho bot để ngừng.</p>
                <Button className="self-start" icon="open_in_new" loading={busy === 'link'} onClick={connect}>Kết nối Telegram</Button>
                {link && (
                  <Notice
                    tone="info"
                    title="Mở Telegram và bấm Start"
                    action={<a href={link.url} target="_blank" rel="noreferrer" className="font-medium text-blue-700 underline underline-offset-2">Mở Telegram</a>}
                  >
                    Liên kết dùng một lần, hết hạn lúc {formatClock(link.expires_at)}. Trang tự cập nhật khi kết nối xong. Muốn nhận trong một nhóm: thêm bot @{link.bot_username} vào nhóm rồi gửi lệnh /start kèm mã trong liên kết.
                  </Notice>
                )}
              </>
            ) : (
              <Notice tone="warning">Hệ thống chưa có bot Telegram. Quản trị viên tạo bot bằng @BotFather rồi đặt PLATE_TELEGRAM_BOT_TOKEN trong file .env của backend (xem README).</Notice>
            )}
          </section>

          {data.webhook.allowed && (
            <section className="flex flex-col gap-2">
              <h3 className="text-base font-medium text-slate-900">Webhook (cho hệ thống khác)</h3>
              <p className="text-sm text-slate-500">Mỗi cảnh báo được gửi bằng POST JSON tới địa chỉ https, kèm chữ ký X-Plate-Signature (HMAC-SHA256) để nơi nhận kiểm tra. Lỗi tạm thời được gửi lại trong khoảng 1,5 giờ.</p>
              <form onSubmit={add} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
                <Field label="Địa chỉ nhận" error={webhookError}>
                  {(props) => <Input {...props} type="url" inputMode="url" placeholder="https://..." maxLength={2000} value={webhook.target} onChange={(event) => setWebhook({ ...webhook, target: event.target.value })} />}
                </Field>
                <Field label="Tên">
                  {(props) => <Input {...props} maxLength={100} placeholder="VD: Trung tâm" value={webhook.label} onChange={(event) => setWebhook({ ...webhook, label: event.target.value })} />}
                </Field>
                <Field label="Gửi">
                  {(props) => (
                    <Select {...props} value={webhook.min_priority} onChange={(event) => setWebhook({ ...webhook, min_priority: event.target.value })}>
                      {MIN_PRIORITY_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </Select>
                  )}
                </Field>
                <Button type="submit" icon="add" loading={busy === 'webhook'}>Thêm</Button>
              </form>
              {secret && (
                <Notice
                  tone="success"
                  title={`Đã thêm ${secret.name}`}
                  action={<Button size="sm" variant="ghost" icon="copy" onClick={() => copy(secret.value, toast)}>Chép khóa</Button>}
                >
                  Khóa ký (chỉ hiện lần này, hãy lưu lại cho nơi nhận): <code className="break-all font-mono text-sm">{secret.value}</code>
                </Notice>
              )}
            </section>
          )}

          <section className="flex flex-col gap-2">
            <h3 className="text-base font-medium text-slate-900">Kênh của bạn</h3>
            {!data.items.length ? (
              <EmptyState compact icon="bell" title="Chưa có kênh nào" description="Cảnh báo hiện chỉ hiện trên trang Camera live." />
            ) : (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {data.items.map((channel) => (
                  <li key={channel.id} className="flex flex-col gap-2 px-3 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 break-all font-medium text-slate-900">{channelName(channel)}</span>
                      {!channel.enabled && <Badge>Đã tắt</Badge>}
                      {channel.last_error && <Badge tone="danger" title={channel.last_error}>Lỗi gửi</Badge>}
                    </div>
                    <p className="text-sm text-slate-500">
                      {channel.last_error
                        ? `Lần gửi lỗi gần nhất (${formatDateTime(channel.last_error_at)}): ${deliveryError(channel.last_error)}.`
                        : channel.last_sent_at ? `Gửi thành công lần cuối: ${formatDateTime(channel.last_sent_at)}.` : 'Chưa gửi tin nào.'}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <Checkbox label="Bật" checked={channel.enabled} disabled={busy === channel.id} onChange={(event) => change(channel, { enabled: event.target.checked })} />
                      <Select aria-label={`Mức gửi của ${channelName(channel)}`} className="w-auto" value={channel.min_priority} disabled={busy === channel.id} onChange={(event) => change(channel, { min_priority: event.target.value })}>
                        {MIN_PRIORITY_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                      </Select>
                      <Button size="sm" icon="bell" disabled={!channel.enabled} loading={busy === channel.id} onClick={() => test(channel)}>Gửi thử</Button>
                      <Button size="sm" variant="ghost" icon="delete" onClick={() => setRemoving(channel)}>Xóa</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {deliveries.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className="text-base font-medium text-slate-900">Tin gửi gần đây</h3>
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
                {deliveries.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
                    <span className="text-slate-500">{formatDateTime(item.created_at)}</span>
                    <span className="font-mono font-medium text-slate-900">{item.kind === 'test' ? 'Tin thử' : item.plate}</span>
                    <span className="min-w-0 flex-1 truncate text-slate-500">{deliveryChannel(item)}</span>
                    <Badge tone={DELIVERY_STATUS[item.status]?.tone || 'neutral'} title={item.last_error || undefined}>{DELIVERY_STATUS[item.status]?.label || item.status}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      <ConfirmDialog
        open={Boolean(removing)}
        title="Xóa kênh thông báo?"
        message={removing ? `${channelName(removing)} sẽ không nhận cảnh báo nữa; lịch sử gửi của kênh cũng bị xóa.` : ''}
        confirmLabel="Xóa"
        danger
        loading={Boolean(removing) && busy === removing?.id}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      />
    </Card>
  )
}

export default NotificationsCard

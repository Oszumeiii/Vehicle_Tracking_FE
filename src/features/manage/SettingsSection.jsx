import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/hooks/useAuth'
import { DEFAULT_DISPLAY_SETTINGS, readDisplaySettings, saveDisplaySettings } from '../../lib/displaySettings'
import { Badge, Button, Card, Checkbox, DetailList, PageHeader, SegmentedControl, useToast } from '../../ui'
import { NotificationsCard } from './NotificationsCard'

/** Personal preferences (stored in this browser) and the signed-in account. */
export function SettingsSection() {
  const { user } = useAuth()
  const toast = useToast()
  const [settings, setSettings] = useState(readDisplaySettings)
  const isAdmin = user?.role === 'admin'

  const change = (next) => {
    const merged = { ...settings, ...next }
    setSettings(merged)
    if (saveDisplaySettings(merged)) toast.success('Đã lưu. Áp dụng ở lần mở trang Tra cứu video tiếp theo.')
    else toast.error('Trình duyệt chặn lưu cài đặt. Kiểm tra quyền lưu trữ của trang.')
  }
  const isDefault = settings.topK === DEFAULT_DISPLAY_SETTINGS.topK && settings.autoplayNext === DEFAULT_DISPLAY_SETTINGS.autoplayNext

  return (
    <>
      <PageHeader title="Cài đặt" description="Nơi nhận cảnh báo biển số theo dõi, tuỳ chọn hiển thị lưu trên trình duyệt này, và thông tin tài khoản đang đăng nhập." />
      <div className="flex flex-col gap-5">
        <NotificationsCard />
        <Card
          title="Tra cứu video"
          description="Thay đổi được lưu ngay."
          actions={!isDefault && <Button size="sm" variant="ghost" icon="restart_alt" onClick={() => change(DEFAULT_DISPLAY_SETTINGS)}>Khôi phục mặc định</Button>}
        >
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-base font-medium text-slate-900">Số kết quả hiển thị mặc định</p>
                <p className="text-sm text-slate-500">Số đoạn video có biển số khớp nhất được liệt kê sau mỗi lần tra cứu.</p>
              </div>
              <SegmentedControl
                label="Số kết quả hiển thị mặc định"
                value={settings.topK}
                onChange={(topK) => change({ topK })}
                options={[{ value: '3', label: '3' }, { value: '5', label: '5' }, { value: '10', label: '10' }]}
              />
            </div>
            <Checkbox
              label="Tự phát đoạn tiếp theo khi đoạn đang xem kết thúc"
              checked={settings.autoplayNext}
              onChange={(event) => change({ autoplayNext: event.target.checked })}
            />
          </div>
        </Card>

        <Card title="Tài khoản">
          <DetailList
            items={[
              ['Tên hiển thị', user?.full_name || user?.name],
              ['Email', user?.email],
              ['Vai trò', isAdmin ? <Badge key="r" tone="info">Quản trị viên</Badge> : <Badge key="r">Thành viên</Badge>],
            ]}
          />
          <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-500">
            {isAdmin
              ? <>Đổi tên hoặc mật khẩu ở mục <Link to="/manage/users" className="font-medium text-blue-700 underline underline-offset-2">Tài khoản</Link>. Đổi mật khẩu sẽ đăng xuất bạn khỏi mọi thiết bị.</>
              : 'Muốn đổi tên hoặc mật khẩu, hãy nhờ quản trị viên.'}
          </p>
        </Card>
      </div>
    </>
  )
}

export default SettingsSection

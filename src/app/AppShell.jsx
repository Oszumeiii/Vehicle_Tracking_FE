import { Suspense, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { TopNavBar } from '../components/layout/TopNavBar'
import { SideNavBar, useBackendHealth } from '../components/layout/SideNavBar'
import { SystemAlerts } from '../components/layout/SystemAlerts'
import { MaterialIcon } from '../components/common/MaterialIcon'

function OfflineBar() {
  const health = useBackendHealth()
  if (!health.isError) return null
  return (
    <div role="alert" className="flex shrink-0 items-center gap-2 border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800 md:px-6">
      <MaterialIcon name="error" className="text-[16px]" />
      <span className="flex-1">
        {health.error?.status === 0
          ? 'Không kết nối được máy chủ. Dữ liệu có thể chưa cập nhật; ứng dụng tự thử lại sau 30 giây.'
          : `Máy chủ báo chưa sẵn sàng: ${health.error?.message || 'lỗi không rõ'} Một số chức năng có thể không chạy.`}
      </span>
      <button type="button" onClick={() => health.refetch()} className="font-medium underline underline-offset-2">Thử lại ngay</button>
    </div>
  )
}

/** Shared layout for every signed-in route: sidebar, connection banner, and the page in <Outlet/>. */
export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <div className="flex h-dvh overflow-hidden bg-slate-50 text-slate-900">
      <a href="#main-content" className="skip-link">Bỏ qua menu, đến nội dung</a>
      <SideNavBar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavBar menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((open) => !open)} />
        <OfflineBar />
        <SystemAlerts />
        <main id="main-content" tabIndex={-1} className="flex min-h-0 flex-1 flex-col overflow-hidden focus:outline-none">
          <Suspense fallback={<div role="status" className="flex flex-1 items-center justify-center p-6 text-sm text-slate-500">Đang tải trang…</div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

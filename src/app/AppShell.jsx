import { Suspense, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { TopNavBar } from '../components/layout/TopNavBar'
import { SideNavBar } from '../components/layout/SideNavBar'

/** Shared layout for every signed-in route: top bar, sidebar, and the page in <Outlet/>. */
export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <div className="h-dvh flex flex-col bg-background text-on-surface antialiased overflow-hidden">
      <a href="#main-content" className="skip-link">Bỏ qua menu, đến nội dung</a>
      <TopNavBar menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((open) => !open)} />
      <div className="pt-14 flex flex-1 min-h-0">
        <SideNavBar open={menuOpen} onClose={() => setMenuOpen(false)} />
        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          <Suspense fallback={<div role="status" className="flex-1 flex items-center justify-center p-6 text-sm text-secondary">Đang tải trang…</div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

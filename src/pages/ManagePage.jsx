import { Suspense } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'
import { MANAGE_ITEMS } from '../app/routes'
import { SkeletonList, SubNav, usePageTitle } from '../ui'

/** "Quản lý": labelling, media and jobs, accounts, audit log and personal settings. */
export function ManagePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const items = MANAGE_ITEMS.filter((item) => !item.adminOnly || user?.role === 'admin')
  const current = items.find((item) => pathname.startsWith(`/manage/${item.value}`)) || items[0]
  usePageTitle(current ? `${current.label} · Quản lý` : 'Quản lý')

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 md:flex-row md:gap-8 md:px-6 md:py-6">
        <div className="shrink-0 md:w-48">
          <p className="mb-2 hidden px-3 text-xs font-medium text-slate-500 md:block">Quản lý</p>
          <SubNav label="Mục quản lý" items={items} value={current?.value} onChange={(value) => navigate(`/manage/${value}`)} />
        </div>
        <div className="min-w-0 flex-1">
          <Suspense fallback={<SkeletonList rows={6} />}>
            <Outlet />
          </Suspense>
        </div>
      </div>
    </div>
  )
}

export default ManagePage

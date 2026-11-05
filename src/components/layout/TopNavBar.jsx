import { Link } from 'react-router-dom'
import { MaterialIcon } from '../common/MaterialIcon'

/** Phone-only bar: menu button and app name (the sidebar carries both on wider screens). */
export function TopNavBar({ onToggleMenu, menuOpen }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-2 md:hidden">
      <button
        type="button"
        onClick={onToggleMenu}
        aria-label="Mở menu điều hướng"
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
        className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100"
      >
        <MaterialIcon name="menu" className="text-[20px]" />
      </button>
      <Link to="/search" className="text-base font-semibold text-slate-900">Vehicle Tracking</Link>
    </header>
  )
}

export default TopNavBar

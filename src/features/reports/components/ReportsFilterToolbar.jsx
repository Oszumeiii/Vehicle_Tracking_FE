import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Filter & Search Toolbar for Cases and Reports
 */
export function ReportsFilterToolbar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  totalCount = 0,
  verifiedCount = 0,
  pendingCount = 0,
  onExportCsv,
}) {
  const filterChips = [
    { id: 'all', label: 'Tất cả', count: totalCount },
    { id: 'verified', label: 'Đã xác nhận', count: verifiedCount },
    { id: 'pending', label: 'Chờ xác minh', count: pendingCount },
  ]

  return (
    <div className="px-space-lg py-space-md border-b border-outline-variant/40 bg-surface-container-lowest flex flex-wrap lg:flex-nowrap items-center justify-between gap-space-md select-none">
      {/* Search & Select Group */}
      <div className="flex flex-wrap items-center gap-space-sm flex-1">
        {/* Search Plate & Case Number */}
        <div className="relative min-w-[280px] flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-secondary">
            <MaterialIcon name="search" className="text-base" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value.toUpperCase())}
            placeholder="Tìm theo Biển số xe..."
            className="w-full h-9 pl-9 pr-8 rounded-lg border border-outline-variant bg-surface-container-lowest font-mono text-code-tabular text-on-surface placeholder:text-secondary focus:border-primary focus:ring-1 focus:ring-primary outline-none uppercase"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-secondary hover:text-on-surface cursor-pointer"
              title="Xóa tìm kiếm"
            >
              <MaterialIcon name="close" className="text-sm" />
            </button>
          )}
        </div>

        {/* Secondary Status Chips */}
        <div className="flex items-center gap-1">
          {filterChips.map((chip) => {
            const isChipActive = statusFilter === chip.id
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => onStatusFilterChange(chip.id)}
                className={`px-2.5 py-1 rounded border font-label-sm text-label-sm transition-colors cursor-pointer ${
                  isChipActive
                    ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                    : 'border-outline-variant/60 text-secondary hover:bg-surface-container-low'
                }`}
              >
                {chip.label} ({chip.count})
              </button>
            )
          })}
        </div>
      </div>

      {/* Action Buttons Group */}
      <div className="flex items-center gap-space-sm shrink-0">
        <button
          type="button"
          onClick={() => {
            if (onExportCsv) onExportCsv()
            else alert('Đang xuất bảng dữ liệu sang tệp CSV...')
          }}
          className="h-9 px-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label-md text-label-md hover:bg-surface-container-low transition-colors flex items-center gap-1.5 active:scale-95 cursor-pointer"
        >
          <MaterialIcon name="table_view" className="text-base text-tertiary-container" />
          <span>Xuất báo cáo</span>
        </button>
      </div>
    </div>
  )
}

export default ReportsFilterToolbar

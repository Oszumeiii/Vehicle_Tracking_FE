import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Filter & Search Toolbar for Cases and Reports
 */
export function ReportsFilterToolbar({
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  onExportExcel,
  onCreateCase,
}) {
  const filterChips = [
    { id: 'all', label: 'Tất cả', count: '1,482' },
    { id: 'verified', label: 'Đã lập biên bản', count: '912' },
    { id: 'pending', label: 'Chờ xác minh', count: '48' },
    { id: 'archived', label: 'Đã lưu trữ', count: '522' },
  ]

  return (
    <div className="px-space-lg py-space-md border-b border-outline-variant/40 bg-surface-container-lowest flex flex-wrap lg:flex-nowrap items-center justify-between gap-space-md">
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
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm theo Biển số xe, Mã vụ việc (#INV)..."
            className="w-full h-9 pl-9 pr-8 rounded-lg border border-outline-variant bg-surface-container-lowest font-mono text-code-tabular text-on-surface placeholder:text-secondary focus:border-primary focus:ring-1 focus:ring-primary outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-secondary hover:text-on-surface"
              title="Xóa tìm kiếm"
            >
              <MaterialIcon name="close" className="text-sm" />
            </button>
          )}
        </div>

        {/* Date Range Selector */}
        <div 
          onClick={() => alert('Chọn khoảng thời gian tra cứu từ hệ thống lưu trữ camera')}
          className="flex items-center gap-1.5 h-9 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-secondary text-body-md font-body-md cursor-pointer hover:bg-surface-container-low transition-colors select-none"
        >
          <MaterialIcon name="calendar_today" className="text-base text-secondary" />
          <span className="text-on-surface font-label-md">Từ ngày 15/05/2026 đến 22/05/2026</span>
          <MaterialIcon name="arrow_drop_down" className="text-sm text-secondary" />
        </div>

        {/* Status Dropdown Filter */}
        <div 
          onClick={() => {
            const next = activeFilter === 'all' ? 'verified' : activeFilter === 'verified' ? 'pending' : 'all'
            onFilterChange(next)
          }}
          className="flex items-center gap-1.5 h-9 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-secondary text-body-md font-body-md cursor-pointer hover:bg-surface-container-low transition-colors select-none"
        >
          <MaterialIcon name="filter_list" className="text-base text-secondary" />
          <span className="text-on-surface font-label-md">
            Trạng thái: <strong>{activeFilter === 'all' ? 'Tất cả' : activeFilter === 'verified' ? 'Đã lập biên bản' : 'Chờ xác minh'}</strong>
          </span>
          <MaterialIcon name="expand_more" className="text-sm text-secondary" />
        </div>

        {/* Secondary Status Chips */}
        <div className="hidden xl:flex items-center gap-1 select-none">
          {filterChips.map((chip) => {
            const isChipActive = activeFilter === chip.id
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => onFilterChange(chip.id)}
                className={`px-2.5 py-1 rounded border font-label-sm text-label-sm transition-colors cursor-pointer ${
                  isChipActive
                    ? 'border-outline-variant bg-surface-container-low text-primary font-semibold'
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
            if (onExportExcel) onExportExcel()
            else alert('Đang xuất bảng dữ liệu các vụ việc sang tệp Microsoft Excel (.xlsx)...')
          }}
          className="h-9 px-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label-md text-label-md hover:bg-surface-container-low transition-colors flex items-center gap-1.5 active:scale-95 select-none"
        >
          <MaterialIcon name="table_view" className="text-base text-tertiary-container" />
          <span>Xuất danh sách Excel</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (onCreateCase) onCreateCase()
            else alert('Mở trình tạo hồ sơ vụ án truy vết phương tiện mới...')
          }}
          className="h-9 px-3.5 rounded-lg bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container transition-colors flex items-center gap-1.5 active:scale-95 shadow-none select-none"
        >
          <MaterialIcon name="note_add" className="text-base" />
          <span>Tạo hồ sơ mới</span>
        </button>
      </div>
    </div>
  )
}

export default ReportsFilterToolbar

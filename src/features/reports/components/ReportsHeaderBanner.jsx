import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Page Header Banner with Status Chips & Telemetry Metrics
 */
export function ReportsHeaderBanner({ totalCases = 0, verifiedCount = 0, pendingCount = 0 }) {
  return (
    <div className="px-space-lg pt-space-lg pb-space-md border-b border-outline-variant/60 bg-surface-container-lowest shrink-0 select-none">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-headline-xl text-headline-xl text-on-surface font-bold tracking-tight">
              Nhật ký theo dõi &amp; Báo cáo nhận diện xe
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-label-sm font-label-sm bg-surface-container text-primary border border-outline-variant">
              <MaterialIcon name="verified_user" className="text-xs" />
              Đồ án PBL6
            </span>
          </div>
          <p className="font-body-md text-body-md text-secondary mt-1">
            Quản lý dữ liệu trích xuất biển số xe từ hệ thống camera giám sát giao thông
          </p>
        </div>

        {/* Quick System Telemetry Metrics */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-bright">
            <MaterialIcon name="storage" className="text-primary text-base" />
            <div className="flex flex-col">
              <span className="font-mono text-code-sm text-secondary">Tổng lượt ghi nhận</span>
              <span className="font-mono text-code-tabular text-on-surface font-semibold">
                {totalCases} Bản ghi
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-bright">
            <MaterialIcon name="verified" className="text-emerald-600 text-base" />
            <div className="flex flex-col">
              <span className="font-mono text-code-sm text-secondary">Đã xác minh</span>
              <span className="font-mono text-code-tabular text-emerald-700 font-semibold">
                {verifiedCount} Bản ghi
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-bright">
            <MaterialIcon name="pending_actions" className="text-amber-600 text-base" />
            <div className="flex flex-col">
              <span className="font-mono text-code-sm text-secondary">Chờ soát xét</span>
              <span className="font-mono text-code-tabular text-amber-700 font-semibold">
                {pendingCount} Bản ghi
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ReportsHeaderBanner

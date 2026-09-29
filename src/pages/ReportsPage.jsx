import React, { useState, useMemo } from 'react'
import { TopNavBar } from '../components/layout/TopNavBar'
import { SideNavBar } from '../components/layout/SideNavBar'
import { ReportsHeaderBanner } from '../features/reports/components/ReportsHeaderBanner'
import { ReportsFilterToolbar } from '../features/reports/components/ReportsFilterToolbar'
import { ReportsTable } from '../features/reports/components/ReportsTable'
import { ReportInspectorPane } from '../features/reports/components/ReportInspectorPane'
import { mockCasesData } from '../features/reports/data/mockReportsData'

/**
 * Forensic Evidence History & Case Reports Page (VAIS-Forensic ALPR)
 */
export function ReportsPage({ onTabChange }) {
  const [selectedCase, setSelectedCase] = useState(mockCasesData[0])
  const [isInspectorOpen, setIsInspectorOpen] = useState(true)
  const [searchQuery, setSearchQuery] = useState('#INV-2026-001')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'verified' | 'pending' | 'archived'

  // Filter cases based on search term & status
  const filteredCases = useMemo(() => {
    return mockCasesData.filter((item) => {
      const matchQuery =
        !searchQuery.trim() ||
        item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.plate.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.videoSource.toLowerCase().includes(searchQuery.toLowerCase())

      const matchStatus =
        statusFilter === 'all' || item.status === statusFilter

      return matchQuery && matchStatus
    })
  }, [searchQuery, statusFilter])

  const handleSelectCase = (caseItem) => {
    setSelectedCase(caseItem)
    setIsInspectorOpen(true)
  }

  return (
    <div className="h-full flex flex-col font-body-md text-body-md text-on-surface bg-background antialiased selection:bg-primary selection:text-on-primary overflow-x-hidden">
      {/* Top Navigation Bar */}
      <TopNavBar activeTab="reports" onTabChange={onTabChange} />

      {/* Main Container with SideNav and Multi-Pane Content */}
      <div className="pt-14 flex flex-1 h-[calc(100vh-3.5rem)] overflow-hidden">
        {/* Left Side Navigation Bar */}
        <SideNavBar
          activeSection="evidence_log"
          onSectionChange={(sectionId) => {
            if (sectionId === 'live_tracking' && onTabChange) {
              onTabChange('dashboard')
            }
          }}
          onOpenNewCase={() => alert('Khởi tạo ca điều tra trích xuất phương tiện mới...')}
        />

        {/* Center & Right Multi-Pane Workspace Canvas */}
        <main className="flex-1 flex flex-col min-w-0 bg-background overflow-hidden relative">
          {/* Page Header Banner with Status Chips & Telemetry */}
          <ReportsHeaderBanner totalCases="1,482" complianceRate="99.4%" />

          {/* Filter & Search Toolbar */}
          <ReportsFilterToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            activeFilter={statusFilter}
            onFilterChange={setStatusFilter}
            onExportExcel={() => alert('Đang xuất danh sách hồ sơ điều tra sang Excel...')}
            onCreateCase={() => alert('Mở bảng tạo hồ sơ bằng chứng mới...')}
          />

          {/* Main Layout Body: Table & Interactive Side Preview Panel */}
          <div className="flex-1 flex overflow-hidden p-space-md gap-space-md">
            {/* Table Container */}
            <ReportsTable
              cases={filteredCases}
              selectedCaseId={selectedCase?.id}
              onSelectCase={handleSelectCase}
              onOpenVideoSession={(c) =>
                alert(`Đang tải luồng video nguồn ${c.videoSource} đồng bộ tại điểm mốc ${c.queryTime}...`)
              }
              onExportPdf={handleSelectCase}
            />

            {/* Persistent Forensic Inspector Pane */}
            {isInspectorOpen && selectedCase && (
              <ReportInspectorPane
                caseData={selectedCase}
                onClose={() => setIsInspectorOpen(false)}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

export default ReportsPage

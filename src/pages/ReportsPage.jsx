import React, { useState, useEffect, useCallback } from 'react'
import { TopNavBar } from '../components/layout/TopNavBar'
import { SideNavBar } from '../components/layout/SideNavBar'
import { ReportsHeaderBanner } from '../features/reports/components/ReportsHeaderBanner'
import { ReportsFilterToolbar } from '../features/reports/components/ReportsFilterToolbar'
import { ReportsTable } from '../features/reports/components/ReportsTable'
import { ReportInspectorPane } from '../features/reports/components/ReportInspectorPane'
import { reportService } from '../features/reports/services/reportService'

/**
 * Forensic Evidence History & Case Reports Page (VAIS-Forensic ALPR)
 */
export function ReportsPage({ onTabChange }) {
  const [casesList, setCasesList] = useState([])
  const [selectedCase, setSelectedCase] = useState(null)
  const [isInspectorOpen, setIsInspectorOpen] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const fetchCases = useCallback(() => {
    reportService.getCases({ search: searchQuery, status: statusFilter }).then((data) => {
      if (Array.isArray(data)) {
        setCasesList(data)
        if (data.length > 0) {
          setSelectedCase((prev) => {
            if (prev && data.some((c) => c.id === prev.id)) {
              return data.find((c) => c.id === prev.id) || data[0]
            }
            return data[0]
          })
        } else {
          setSelectedCase(null)
        }
      }
    })
  }, [searchQuery, statusFilter])

  // Fetch real cases/sightings from Backend
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCases()
    }, 150)
    return () => clearTimeout(timer)
  }, [fetchCases])

  const handleSelectCase = (caseItem) => {
    setSelectedCase(caseItem)
    setIsInspectorOpen(true)
  }

  // Export current table to CSV with UTF-8 BOM
  const handleExportCsv = () => {
    if (casesList.length === 0) {
      alert('Không có dữ liệu báo cáo nào để xuất.')
      return
    }

    const headers = ['Mã hồ sơ', 'Biển số', 'Trạng thái duyệt', 'Trạng thái máy đọc', 'Nguồn video', 'Thời gian']
    const rows = casesList.map((c) => [
      c.id,
      `"${c.plate}"`,
      `"${c.statusLabel}"`,
      `"${c.machineStatusLabel || 'Chờ OCR'}"`,
      `"${c.videoSource}"`,
      `"${c.timestampFormatted}"`,
    ])

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `bao-cao-alpr-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const verifiedCount = casesList.filter((c) => c.status === 'verified').length
  const pendingCount = casesList.filter((c) => c.status === 'pending').length

  return (
    <div className="h-full flex flex-col font-body-md text-body-md text-on-surface bg-background antialiased selection:bg-primary selection:text-on-primary overflow-x-hidden">
      <TopNavBar activeTab="reports" onTabChange={onTabChange} />

      <div className="pt-14 flex flex-1 h-[calc(100vh-3.5rem)] overflow-hidden">
        <SideNavBar
          activeSection="reports"
          onSectionChange={onTabChange}
          onOpenNewCase={() => onTabChange && onTabChange('dashboard')}
        />

        <main className="flex-1 flex flex-col p-space-lg overflow-y-auto bg-surface-container-low/30">
          <ReportsHeaderBanner
            totalCases={casesList.length}
            verifiedCount={verifiedCount}
            pendingCount={pendingCount}
          />

          <ReportsFilterToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            totalCount={casesList.length}
            verifiedCount={verifiedCount}
            pendingCount={pendingCount}
            onExportCsv={handleExportCsv}
          />

          <div className="flex-1 flex gap-space-lg overflow-hidden min-h-[460px] mt-4">
            <ReportsTable
              cases={casesList}
              selectedCaseId={selectedCase?.id}
              onSelectCase={handleSelectCase}
              onOpenVideoSession={(c) => {
                if (onTabChange) {
                  onTabChange('dashboard', {
                    jobId: c?.jobId,
                    mediaId: c?.mediaId,
                    appearanceId: c?.rawId,
                    startSeconds: c?.startSeconds,
                    endSeconds: c?.endSeconds,
                    plate: c?.plate,
                    videoSource: c?.videoSource,
                  })
                }
              }}
              onExportPdf={(c) => alert(`Khởi tạo xuất tài liệu PDF cho hồ sơ ${c.id}...`)}
            />

            {isInspectorOpen && selectedCase && (
              <ReportInspectorPane
                caseData={selectedCase}
                onClose={() => setIsInspectorOpen(false)}
                onCaseUpdated={fetchCases}
                onOpenVideoSession={(c) => {
                  if (onTabChange) {
                    onTabChange('dashboard', {
                      jobId: c?.jobId,
                      mediaId: c?.mediaId,
                      appearanceId: c?.rawId,
                      startSeconds: c?.startSeconds,
                      endSeconds: c?.endSeconds,
                      plate: c?.plate,
                      videoSource: c?.videoSource,
                    })
                  }
                }}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

export default ReportsPage

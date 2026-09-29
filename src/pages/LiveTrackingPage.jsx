import React, { useState } from 'react'
import { TopNavBar } from '../components/layout/TopNavBar'
import { TacticalQueryBar } from '../features/tracking/components/TacticalQueryBar'
import { ForensicVideoStage } from '../features/tracking/components/ForensicVideoStage'
import { ForensicTimeline } from '../features/tracking/components/ForensicTimeline'
import { SegmentCardsList } from '../features/tracking/components/SegmentCardsList'
import { mockTrackingSegments } from '../features/tracking/data/mockTrackingSegments'

/**
 * VAIS-Forensic ALPR - Live Video Tracking Workstation ("Bàn làm việc" / "Truy vết trực tiếp")
 */
export function LiveTrackingPage({ onTabChange }) {
  const [segments, setSegments] = useState(mockTrackingSegments)
  const [activeSegment, setActiveSegment] = useState(mockTrackingSegments[0])
  const [targetPlate, setTargetPlate] = useState('43A-123.45')
  const [videoSource] = useState('CAM04_NguyenVanLinh_08h-09h30.mp4')
  const [topKOption, setTopKOption] = useState('5')
  const [showGrid, setShowGrid] = useState(false)
  const [isScanning, setIsScanning] = useState(false)

  const handleStartTracking = () => {
    setIsScanning(true)
    setTimeout(() => {
      setIsScanning(false)
      // Update target plate on all segments
      const updated = segments.map((s) => ({
        ...s,
        plate: targetPlate || '43A-123.45',
      }))
      setSegments(updated)
      setActiveSegment(updated[0])
      alert(`Đã hoàn tất truy vết ALPR cho biển kiểm soát ${targetPlate}: Tìm thấy 5 đoạn video xuất hiện rõ nhất với độ khớp cao nhất 98.2%.`)
    }, 1200)
  }

  const handleSelectSegment = (seg) => {
    setActiveSegment(seg)
  }

  return (
    <div className="bg-background text-on-surface h-full flex flex-col font-body-md text-body-md overflow-hidden antialiased select-none">
      {/* Top Navigation Bar */}
      <TopNavBar activeTab="dashboard" onTabChange={onTabChange} />

      {/* Sub-Header: Tactical Query Control Bar */}
      <div className="pt-14 shrink-0">
        <TacticalQueryBar
          targetPlate={targetPlate}
          onTargetPlateChange={setTargetPlate}
          videoSource={videoSource}
          topKOption={topKOption}
          onTopKChange={setTopKOption}
          onStartTracking={handleStartTracking}
          isScanning={isScanning}
        />
      </div>

      {/* Main Workspace: 2-Column Viewport (Left 65% / Right 35%) */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden w-full h-[calc(100vh-7rem)] bg-background">
        {/* Left Column (65%): Forensic Video Player & Multi-Track Timeline */}
        <section className="lg:w-[65%] w-full flex flex-col border-r border-outline-variant bg-surface-container-lowest overflow-hidden">
          <ForensicVideoStage
            activeSegment={activeSegment}
            showGrid={showGrid}
            onCaptureFrame={(seg) =>
              alert(`Đã trích xuất và bảo lưu khung hình bằng chứng: ${seg?.frame || 'Frame 46,080'}`)
            }
          />

          <ForensicTimeline
            segments={segments}
            activeSegmentId={activeSegment.id}
            onSelectSegment={handleSelectSegment}
            showGrid={showGrid}
            onToggleGrid={() => setShowGrid((prev) => !prev)}
          />
        </section>

        {/* Right Column (35%): Top K Forensic Evidence Segments List */}
        <SegmentCardsList
          segments={segments}
          activeSegmentId={activeSegment.id}
          onSelectSegment={handleSelectSegment}
          onDownloadClip={(seg) =>
            alert(`Khởi tạo gói tải xuống phân đoạn video #${seg.id} (${seg.duration}) định dạng MP4 HD...`)
          }
          onPinEvidence={(seg) =>
            alert(`Đã lưu phân đoạn #${seg.id} làm chứng cứ số trong hồ sơ chuyên án.`)
          }
        />
      </main>
    </div>
  )
}

export default LiveTrackingPage

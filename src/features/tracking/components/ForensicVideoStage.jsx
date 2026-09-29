import React, { useState } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Forensic Video Stage Container with Real-time AI Overlays & Telemetry HUD
 */
export function ForensicVideoStage({
  activeSegment,
  showGrid = false,
  onCaptureFrame,
}) {
  const [isZoomedPlate, setIsZoomedPlate] = useState(false)

  const videoStreamImage =
    activeSegment?.fullImage ||
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCS599lEhhnGYZEJc1JgU1puk-7vWq6BSm_yNYd3qQK39qV47nDSwduYfpwX_KxBIc3hB8yVNL9ugig9aDHg7H21whkemCXC_FlUJHWsZWjMwqxvKmOxLpgrGpx2uxZNdtNANfzyecVoJG0JhkqGlswV5KP4wDBXJTk2tTFHZvtF4XcIpkZrbU6ze6_wipLg4oGaZhAmOFAmH01oUEC0st-y66Y-_1uYQvkhvwSeSlyXmDZyOzSqcAAYQ'

  return (
    <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden select-none">
      {/* Video Canvas Stream with Actual Vehicle */}
      <img
        src={isZoomedPlate ? activeSegment?.plateImage : videoStreamImage}
        alt="Luồng video giám sát hiện trường AI nhận diện"
        className={`w-full h-full object-cover transition-all duration-300 ${
          isZoomedPlate ? 'scale-125' : 'scale-100'
        }`}
        onError={(e) => {
          e.target.src = 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1200&q=80'
        }}
      />

      {/* Grid Overlay if Enabled */}
      {showGrid && (
        <div 
          className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(to_right,#38bdf8_1px,transparent_1px),linear-gradient(to_bottom,#38bdf8_1px,transparent_1px)] bg-[size:48px_48px]" 
          aria-hidden="true"
        />
      )}

      {/* Top Status Bar HUD on Video */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-10">
        <div className="flex items-center gap-2 bg-[#0F172A]/85 backdrop-blur-sm text-white px-3 py-1.5 rounded-lg border border-slate-700/60 shadow">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-mono text-code-sm font-semibold">
            Đang phát: {activeSegment?.title || 'Đoạn #1 (Top 1 tốt nhất)'}
          </span>
          <span className="text-slate-400">|</span>
          <span className="font-mono text-code-sm text-emerald-400 font-bold">
            {activeSegment?.timecode || '00:12:48'} / 01:30:00
          </span>
          <span className="bg-blue-600/80 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded font-label-sm">
            {activeSegment?.frame || 'Khung hình 46,080'}
          </span>
        </div>

        {/* Video Rapid Actions */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => setIsZoomedPlate((prev) => !prev)}
            className={`flex items-center gap-1 text-white text-xs px-2.5 py-1.5 rounded-lg border transition-colors shadow ${
              isZoomedPlate
                ? 'bg-blue-600 border-blue-400'
                : 'bg-[#0F172A]/85 hover:bg-slate-800 border-slate-700/60'
            }`}
          >
            <MaterialIcon name="zoom_in" className="text-[16px] text-blue-400" />
            <span className="font-label-sm text-label-sm">
              {isZoomedPlate ? 'Thu nhỏ toàn cảnh' : 'Phóng to vùng biển số'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onCaptureFrame) onCaptureFrame(activeSegment)
              else alert(`Đã trích xuất và lưu khung hình ${activeSegment?.frame || 'Frame 46,080'} vào kho lưu trữ bằng chứng.`)
            }}
            className="flex items-center gap-1 bg-[#0F172A]/85 hover:bg-slate-800 text-white text-xs px-2.5 py-1.5 rounded-lg border border-slate-700/60 transition-colors shadow"
          >
            <MaterialIcon name="photo_camera" className="text-[16px] text-amber-400" />
            <span className="font-label-sm text-label-sm">Chụp lưu khung hình này</span>
          </button>
        </div>
      </div>

      {/* COMPUTER VISION OVERLAYS (Visible in full view) */}
      {!isZoomedPlate && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          {/* 1. Vehicle Bounding Box (Dashed Green Stroke) */}
          <div className="relative w-[54%] h-[62%] border-2 border-dashed border-[#16A34A] rounded-sm transition-all duration-300">
            {/* Top tag for detected vehicle model */}
            <div className="absolute -top-6 left-0 bg-[#0F172A]/90 text-white px-2 py-0.5 rounded-t text-[11px] font-mono flex items-center gap-1 border-t border-l border-r border-[#16A34A]">
              <MaterialIcon name="directions_car" className="text-[13px] text-emerald-400" />
              <span>{activeSegment?.vehicleInfo || 'Xe ô tô Sedan Trắng (Độ tin cậy: 97.4%)'}</span>
            </div>

            {/* 2. Dual Neon Green Bounding Box surrounding License Plate */}
            <div className="absolute bottom-[22%] left-[41%] w-[22%] h-[15%] border-2 border-[#16A34A] ring-2 ring-emerald-300 ring-opacity-80 rounded-sm bg-emerald-500/10">
              {/* AI Forensic Matching Telemetry Badge */}
              <div className="absolute -top-7 -left-1 flex items-center bg-[#0F172A]/95 text-white border border-emerald-400 px-2 py-0.5 rounded shadow-lg whitespace-nowrap">
                <MaterialIcon name="verified" className="text-emerald-400 text-[14px] mr-1" />
                <span className="font-mono text-code-tabular font-bold text-white text-[12px] tracking-wider mr-1.5">
                  {activeSegment?.plate || '43A-123.45'}
                </span>
                <span className="text-slate-400 text-[10px]">|</span>
                <span className="font-mono text-code-tabular font-semibold text-emerald-400 text-[11px] ml-1.5">
                  Trùng khớp: {activeSegment?.confidenceLabel || '98.2%'}
                </span>
              </div>

              {/* Corner targeting reticles */}
              <div className="absolute -top-1 -left-1 w-2 h-2 border-t-2 border-l-2 border-emerald-300" />
              <div className="absolute -top-1 -right-1 w-2 h-2 border-t-2 border-r-2 border-emerald-300" />
              <div className="absolute -bottom-1 -left-1 w-2 h-2 border-b-2 border-l-2 border-emerald-300" />
              <div className="absolute -bottom-1 -right-1 w-2 h-2 border-b-2 border-r-2 border-emerald-300" />
            </div>
          </div>
        </div>
      )}

      {/* Tactical Telemetry Watermark Corner */}
      <div className="absolute bottom-3 left-3 bg-[#0F172A]/80 backdrop-blur-sm px-2.5 py-1 rounded text-[11px] font-mono text-slate-300 flex items-center gap-3 border border-slate-700/50">
        <span>Tọa độ GPS: {activeSegment?.gps || '16.0592° N, 108.2190° E'}</span>
        <span className="text-slate-500">|</span>
        <span>Ống kính: {activeSegment?.lens || '50mm f/2.8'}</span>
        <span className="text-slate-500">|</span>
        <span className="text-emerald-400 font-semibold">
          Tốc độ ước tính: {activeSegment?.speed || '42 km/h'}
        </span>
      </div>
    </div>
  )
}

export default ForensicVideoStage

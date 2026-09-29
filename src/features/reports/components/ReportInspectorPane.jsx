import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Persistent Forensic Inspector & Judicial Report Preview Pane
 */
export function ReportInspectorPane({ caseData, onClose }) {
  if (!caseData) return null

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPdf = () => {
    const filename = `BaoCao_GiamDinh_${caseData.id.replace('#', '')}_${caseData.plate}.pdf`
    alert(`Đang khởi tạo tệp báo cáo giám định điện tử chuẩn C09/BCA: ${filename}`)
  }

  return (
    <div className="w-[440px] xl:w-[480px] bg-surface-container-lowest border border-outline-variant rounded-lg flex flex-col shrink-0 overflow-hidden shadow-sm animate-fadeIn">
      {/* Modal Header (Legal Document Standard) */}
      <div className="p-space-md border-b border-outline-variant bg-surface-bright flex items-center justify-between select-none">
        <div className="flex items-center gap-2">
          <MaterialIcon name="assignment" className="text-primary text-xl" />
          <div>
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
              Xem trước Báo cáo Giám định Bằng chứng {caseData.id}
            </h3>
            <span className="font-mono text-code-sm text-secondary">
              Trích xuất trực tiếp từ luồng pháp lý
            </span>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="Thu nhỏ / Đóng"
            className="p-1 rounded text-secondary hover:text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <MaterialIcon name="close" className="text-base" />
          </button>
        )}
      </div>

      {/* Document Body Scrollable */}
      <div className="flex-1 overflow-y-auto p-space-md space-y-space-md bg-white">
        {/* Judicial Emblem & Title Simulated Header */}
        <div className="text-center pb-3 border-b border-outline-variant/60 select-none">
          <p className="font-label-sm text-label-sm font-bold tracking-wider text-on-surface uppercase">
            CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
          </p>
          <p className="font-label-sm text-label-sm text-secondary font-medium">
            Độc lập - Tự do - Hạnh phúc
          </p>
          <div className="w-16 h-0.5 bg-outline mx-auto my-1.5" />
          <p className="font-headline-sm text-headline-sm font-bold text-on-surface mt-2 uppercase">
            Báo cáo kết quả giám định kỹ thuật số
          </p>
          <p className="font-mono text-code-sm text-secondary">
            Số văn bản: {caseData.documentNumber || '248/BC-C09/VAIS-ALPR'}
          </p>
        </div>

        {/* Case Summary Key-Value Cards */}
        <div className="bg-surface-bright rounded-lg border border-outline-variant p-3 space-y-2">
          <div className="flex items-center justify-between border-b border-outline-variant/40 pb-1.5">
            <span className="font-label-md text-label-md text-secondary">Đóng dấu thời gian:</span>
            <span className="font-mono text-code-tabular font-medium text-on-surface">
              {caseData.timestampFormatted || '22/05/2026 - 09:15:32 ICT'}
            </span>
          </div>

          <div className="flex items-center justify-between border-b border-outline-variant/40 pb-1.5">
            <span className="font-label-md text-label-md text-secondary">Điều tra viên phụ trách:</span>
            <span className="font-label-md text-label-md font-semibold text-on-surface">
              {caseData.investigator || 'Đại úy Trần Văn Nam'}
            </span>
          </div>

          <div className="flex items-center justify-between border-b border-outline-variant/40 pb-1.5">
            <span className="font-label-md text-label-md text-secondary">Biển kiểm soát nhận diện:</span>
            <span className="font-mono text-code-tabular font-bold text-primary px-2 py-0.5 bg-surface-container rounded border border-outline-variant">
              {caseData.plate}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-label-md text-label-md text-secondary">Loại phương tiện:</span>
            <span className="font-label-md text-label-md font-medium text-on-surface">
              {caseData.vehicleModel || `${caseData.vehicleType}`}
            </span>
          </div>
        </div>

        {/* Keyframes Section (Images & Bounding Boxes) */}
        <div className="space-y-space-sm">
          <div className="flex items-center justify-between select-none">
            <span className="font-label-md text-label-md font-semibold text-on-surface flex items-center gap-1.5">
              <MaterialIcon name="photo_camera" className="text-base text-primary" />
              <span>Hình ảnh Keyframe trích xuất sắc nét</span>
            </span>
            <span className="font-mono text-code-sm text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
              Độ tin cậy: {caseData.maxConfidence}
            </span>
          </div>

          {/* Main Keyframe: Vehicle Snapshot with Bounding Box Overlay */}
          <div className="relative rounded-lg border border-outline-variant overflow-hidden bg-slate-900 group">
            <img
              src={caseData.keyframeImage}
              alt={`Ảnh xe ô tô tại thời điểm ${caseData.queryTime}`}
              className="w-full h-44 object-cover"
              onError={(e) => {
                // Fallback graphic if remote image fails
                e.target.src = 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=600&q=80'
              }}
            />

            {/* Bounding Box Simulated on Image */}
            <div className="absolute inset-x-12 inset-y-6 border-2 border-emerald-500 rounded pointer-events-none">
              <span className="absolute -top-5 left-0 px-1.5 py-0.5 bg-inverse-surface/90 text-inverse-on-surface font-mono text-code-sm font-semibold rounded-t">
                DETECTED: {caseData.plate} [{caseData.maxConfidence}]
              </span>
            </div>

            {/* HUD Metadata overlay */}
            <div className="absolute bottom-2 left-2 right-2 flex justify-between items-center bg-inverse-surface/85 backdrop-blur-xs px-2.5 py-1.5 rounded text-white text-xs font-mono select-none">
              <span>{caseData.frameInfo || 'FRAME: #18,432 (00:12:48.24)'}</span>
              <span className="truncate max-w-[190px]">{caseData.cameraNode || `CAM: ${caseData.videoSource}`}</span>
            </div>
          </div>

          {/* Cropped Plate Detail & GPS Coordinates Grid */}
          <div className="grid grid-cols-2 gap-space-sm">
            {/* Plate Crop */}
            <div className="rounded-lg border border-outline-variant p-2 bg-surface-bright flex flex-col justify-between">
              <span className="font-label-sm text-label-sm text-secondary mb-1 select-none">
                Ảnh phóng to biển số rõ nét:
              </span>
              <div className="h-16 w-full rounded border border-outline overflow-hidden bg-white flex items-center justify-center p-1 relative">
                <img
                  src={caseData.croppedPlateImage}
                  alt={`Ảnh phóng to biển số rõ từng ký tự ${caseData.plate}`}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.target.style.display = 'none'
                  }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between text-xs select-none">
                <span className="font-mono text-code-sm text-secondary">OCR Match</span>
                <span className="font-mono text-code-tabular font-bold text-emerald-700">
                  {caseData.maxConfidence} ISO
                </span>
              </div>
            </div>

            {/* Location & GPS Data */}
            <div className="rounded-lg border border-outline-variant p-2 bg-surface-bright flex flex-col justify-between text-xs">
              <div>
                <span className="font-label-sm text-label-sm text-secondary block mb-1 select-none">
                  Tọa độ không gian (GPS):
                </span>
                <p className="font-medium text-on-surface leading-tight">
                  {caseData.locationName}
                </p>
              </div>
              <div className="mt-2 pt-1 border-t border-outline-variant/60 font-mono text-code-sm text-secondary space-y-0.5 select-none">
                <div className="flex justify-between">
                  <span>LAT:</span>
                  <span className="font-mono text-code-tabular text-on-surface">
                    {caseData.gps?.lat || '16.0583° N'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>LONG:</span>
                  <span className="font-mono text-code-tabular text-on-surface">
                    {caseData.gps?.long || '108.2198° E'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Cryptographic Hash Verification */}
          <div className="p-2 rounded bg-surface-container-low border border-outline-variant/80 flex items-center gap-2">
            <MaterialIcon name="verified" className="text-primary text-base shrink-0" />
            <div className="overflow-hidden">
              <span className="font-mono text-code-sm text-secondary block leading-none select-none">
                Chữ ký số SHA-256 xác thực bằng chứng:
              </span>
              <span className="font-mono text-[11px] text-on-surface truncate block mt-0.5">
                {caseData.sha256Hash}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Action Bar */}
      <div className="p-space-md border-t border-outline-variant bg-surface-bright flex items-center justify-between gap-space-sm shrink-0 select-none">
        <button
          type="button"
          onClick={handlePrint}
          className="flex-1 py-2 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label-md text-label-md hover:bg-surface-container-low transition-colors flex items-center justify-center gap-1.5 active:scale-95"
        >
          <MaterialIcon name="print" className="text-base text-secondary" />
          <span>Đóng / In trực tiếp</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadPdf}
          className="flex-1 py-2 px-3 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md font-semibold hover:bg-primary transition-colors flex items-center justify-center gap-1.5 active:scale-95 shadow-none"
        >
          <MaterialIcon name="download_for_offline" className="text-base" />
          <span>Tải file PDF báo cáo</span>
        </button>
      </div>
    </div>
  )
}

export default ReportInspectorPane

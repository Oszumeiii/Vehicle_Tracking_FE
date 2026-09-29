import React from 'react'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { useClock } from '../hooks/useClock'

/**
 * High-Security Forensic Authentication Layout
 * Includes security micro-bar, live clock, grid pattern viewport, and institutional footer
 */
export function AuthLayout({ children }) {
  const liveTime = useClock(7)

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F8FAFC] text-on-surface antialiased selection:bg-surface-variant selection:text-primary">
      {/* Header Micro-Bar: High-Security Network Indicator */}
      <header className="w-full px-space-lg py-space-sm flex flex-wrap justify-between items-center bg-surface-container-lowest border-b border-outline-variant/30 select-none z-20">
        <div className="flex items-center gap-space-sm">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-mono text-code-sm text-secondary tracking-wider uppercase font-medium">
            V-WAN SECURE NODE: HN-CR04 // ENCRYPTED TLS 1.3
          </span>
        </div>

        <div className="flex items-center gap-space-md mt-1 sm:mt-0">
          <div className="flex items-center gap-space-xs text-secondary font-label-sm text-label-sm">
            <MaterialIcon name="verified_user" className="text-[16px] text-primary" />
            <span>Cổng Xác Thực Số Liên Tục</span>
          </div>

          <span className="text-outline-variant hidden sm:inline">|</span>

          <div className="flex items-center gap-space-xs text-secondary font-mono text-code-sm">
            <MaterialIcon name="schedule" className="text-[15px]" />
            <span aria-live="polite">{liveTime || 'UTC+7 --:--:--'}</span>
          </div>
        </div>
      </header>

      {/* Main Viewport: Centered Authentic Forensic Authentication Card */}
      <main className="flex-1 flex items-center justify-center p-space-md sm:p-space-lg relative overflow-hidden">
        {/* Subtle Background Structural Grid Lines */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[radial-gradient(#004ac6_1px,transparent_1px)] [background-size:24px_24px]" 
          aria-hidden="true" 
        />
        
        {children}
      </main>

      {/* Legal & System Version Footer */}
      <footer className="w-full py-space-md px-space-lg flex flex-col sm:flex-row justify-between items-center border-t border-slate-200/60 bg-surface-container-lowest text-secondary gap-2 select-none z-20">
        <div className="flex flex-wrap items-center gap-2 text-center sm:text-left">
          <span className="font-semibold text-slate-800 text-[13px]">VAIS-Forensic ALPR</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-100 text-slate-600 border border-slate-200 font-medium">
            v3.4.2-PROD
          </span>
          <span className="text-slate-300 hidden sm:inline">•</span>
          <span className="text-body-sm text-secondary">
            Bản quyền Trung tâm Dữ liệu Giám định Kỹ thuật số
          </span>
        </div>

        <div className="flex items-center gap-space-lg text-secondary text-label-sm">
          <a 
            href="#privacy-policy" 
            className="hover:text-primary transition-colors flex items-center gap-1"
          >
            <MaterialIcon name="policy" className="text-[14px]" />
            <span>Chính sách nghiệp vụ bảo mật</span>
          </a>
          <span className="text-slate-300">•</span>
          <a 
            href="tel:19008198" 
            className="hover:text-primary transition-colors flex items-center gap-1"
          >
            <MaterialIcon name="support_agent" className="text-[14px]" />
            <span>Hỗ trợ kỹ thuật: 1900-8198</span>
          </a>
        </div>
      </footer>
    </div>
  )
}

export default AuthLayout

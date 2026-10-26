import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Top branding section of the forensic login card
 */
export function AuthCardHeader() {
  return (
    <div className="flex flex-col items-center text-center mb-space-lg select-none">
      {/* Security Shield & AI Camera Badge Icon */}
      <div className="relative mb-space-md group">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-primary-container flex items-center justify-center text-white shadow-sm ring-4 ring-blue-50">
          <MaterialIcon name="shield" className="text-[30px]" />
        </div>
        <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-surface-container-lowest border border-slate-200 flex items-center justify-center text-primary shadow-xs">
          <MaterialIcon name="videocam" className="text-[14px]" />
        </div>
      </div>

      {/* Project Micro-Badge */}
      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/70 text-primary mb-2.5">
        <span className="w-1.5 h-1.5 rounded-full bg-primary" />
        <span className="text-[10px] uppercase tracking-wider font-semibold">
          ĐỒ ÁN CHUYÊN NGÀNH PBL6 - NHÓM PHÁT TRIỂN PHẦN MỀM
        </span>
      </div>

      {/* Main Title */}
      <h1 className="text-headline-lg text-slate-900 tracking-tight font-bold">
        HỆ THỐNG THEO DÕI PHƯƠNG TIỆN
      </h1>

      {/* Subtitle */}
      <p className="text-body-md text-secondary mt-1 max-w-[380px]">
        Hệ thống nhận diện biển số và theo dõi phương tiện qua video camera
      </p>
    </div>
  )
}

export default AuthCardHeader

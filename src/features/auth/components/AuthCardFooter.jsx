import React from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'

/**
 * Bottom metadata bar of the forensic login card
 */
export function AuthCardFooter({ sessionId = 'SEC-88429-ALPR', stationId = 'CV-ALPR-04' }) {
  return (
    <div className="px-6 py-2.5 bg-slate-50 border-t border-slate-200 flex justify-between items-center select-none">
      <div className="flex items-center gap-1.5 text-secondary">
        <MaterialIcon name="lock_open" className="text-[14px] text-emerald-600" />
        <span className="font-mono text-[10px] uppercase">
          SESSION ID: {sessionId}
        </span>
      </div>
      <div className="flex items-center gap-1 text-slate-500 font-mono text-[10px]">
        <span>MÃ TRẠM:</span>
        <span className="font-semibold text-slate-700">{stationId}</span>
      </div>
    </div>
  )
}

export default AuthCardFooter

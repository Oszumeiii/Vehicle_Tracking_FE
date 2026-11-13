import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { http } from '../../lib/http.js'
import { alertSummary, issueText } from '../../lib/systemHealth.js'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { MaterialIcon } from '../common/MaterialIcon'

const TONES = {
  error: 'border-red-200 bg-red-50 text-red-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
}

/**
 * Operator alerts on every page (administrators): a stopped worker, an always-on camera that
 * does not restart, missing backups, an unavailable model, a stuck queue or a full disk.
 */
export function SystemAlerts() {
  const { user } = useAuth()
  const admin = user?.role === 'admin'
  const health = useQuery({ queryKey: ['system-health'], queryFn: () => http('/system/health'), refetchInterval: 60_000, retry: false, enabled: admin })
  const [open, setOpen] = useState(false)
  const { issues, tone } = alertSummary(health.data?.issues)
  if (!admin || !tone) return null
  const first = issueText(issues[0])
  const shown = open ? issues : issues.slice(0, 1)
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`shrink-0 border-b px-4 py-2 text-sm md:px-6 ${TONES[tone]}`}>
      <div className="flex items-start gap-2">
        <MaterialIcon name="error" className="mt-0.5 text-[16px]" />
        <ul className="min-w-0 flex-1 space-y-1">
          {shown.map((issue, index) => {
            const text = index === 0 ? first : issueText(issue)
            return (
              <li key={`${issue.code}-${issue.subject ?? ''}`}>
                <span className="font-medium">{text.title}.</span>{text.detail ? ` ${text.detail}` : ''}
              </li>
            )
          })}
        </ul>
        {issues.length > 1 && (
          <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="shrink-0 font-medium underline underline-offset-2">
            {open ? 'Thu gọn' : `Xem cả ${issues.length} cảnh báo`}
          </button>
        )}
      </div>
    </div>
  )
}

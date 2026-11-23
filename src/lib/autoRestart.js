import { formatClock } from './format.js'

/**
 * Why a 24/7 camera is off and when it starts again, or null. After short sessions (the
 * source keeps dropping) the worker waits 1, 2, 4... up to 30 minutes before the next
 * one; the API says until when in auto_restart_at.
 */
export function autoRestartText(camera, active, now = Date.now()) {
  if (!camera?.always_on || active || !camera.auto_restart_at) return null
  const at = new Date(camera.auto_restart_at).getTime()
  if (!Number.isFinite(at) || at <= now) return null
  const minutes = Math.max(1, Math.ceil((at - now) / 60_000))
  return `Các phiên gần đây kết thúc sớm (thường do luồng nguồn bị ngắt), nên hệ thống chờ một lúc rồi mới thử lại. Camera tự bật lại lúc ${formatClock(camera.auto_restart_at).slice(0, 5)} (khoảng ${minutes} phút nữa).`
}

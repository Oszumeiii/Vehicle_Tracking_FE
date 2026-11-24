import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alertSummary, issueText } from '../src/lib/systemHealth.js'

const NOW = Date.parse('2026-11-13T12:00:00Z')
const issue = (code, extra = {}) => ({ code, severity: 'error', subject: null, detail: null, since: null, ...extra })

test('alertSummary puts errors first and picks the banner tone', () => {
  assert.deepEqual(alertSummary(undefined), { issues: [], tone: null })
  const warning = issue('BACKUP_OVERDUE', { severity: 'warning' })
  assert.equal(alertSummary([warning]).tone, 'warning')
  const both = alertSummary([warning, issue('WORKER_DOWN')])
  assert.equal(both.tone, 'error')
  assert.deepEqual(both.issues.map((item) => item.code), ['WORKER_DOWN', 'BACKUP_OVERDUE'])
})

test('issueText explains each alert in Vietnamese', () => {
  assert.match(issueText(issue('WORKER_DOWN')).title, /Worker nhận diện không chạy/)
  const camera = issueText(issue('CAMERA_DOWN', { subject: 'Canada Orla', detail: 'Unknown pipeline', since: '2026-11-13T09:00:00Z' }), NOW)
  assert.equal(camera.title, 'Camera 24/7 "Canada Orla" không chạy')
  assert.equal(camera.detail, 'Dừng từ 3 giờ trước. Nguyên nhân: camera dùng một pipeline đã bị đổi tên hoặc xóa')
  assert.equal(issueText(issue('CAMERA_DOWN', { subject: 'A' }), NOW).detail, 'Camera chưa có phiên nào.')
  assert.equal(issueText(issue('BACKUP_OVERDUE'), NOW).detail, 'Chưa có bản sao lưu nào.')
  assert.equal(issueText(issue('BACKUP_OVERDUE', { since: '2026-11-10T12:00:00Z' }), NOW).detail, 'Bản sao lưu gần nhất: 3 ngày trước.')
  const pipeline = issueText(issue('PIPELINE_UNAVAILABLE', { subject: 'SVTRv2', detail: 'Model checkpoint is unavailable' }))
  assert.equal(pipeline.title, 'Pipeline "SVTRv2" không sẵn sàng')
  assert.equal(pipeline.detail, 'Nguyên nhân: thiếu file model (checkpoint).')
  assert.match(issueText(issue('JOBS_WAITING', { since: '2026-11-13T11:00:00Z' }), NOW).detail, /1 giờ trước/)
  assert.match(issueText(issue('DISK_LOW')).title, /gần đầy/)
  const alerts = issueText(issue('ALERTS_FAILING', {
    subject: 'telegram: @tuan',
    detail: '2 alert message(s) not delivered: Telegram: Forbidden: bot was blocked by the user',
  }))
  assert.equal(alerts.title, 'Không gửi được cảnh báo qua Telegram @tuan')
  assert.equal(alerts.detail, '2 tin chưa tới nơi, nguyên nhân: người nhận đã chặn hoặc xóa bot. Kiểm tra kênh ở Quản lý → Cài đặt.')
  assert.match(issueText(issue('ALERTS_FAILING', { subject: 'webhook', detail: '1 alert message(s) not delivered.' })).title, /qua webhook/)
  // A code this build does not know still shows what the server said.
  assert.deepEqual(issueText(issue('NEW_CODE', { detail: 'something' })), { title: 'NEW_CODE', detail: 'something' })
})

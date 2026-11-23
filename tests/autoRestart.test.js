import assert from 'node:assert/strict'
import { test } from 'node:test'
import { autoRestartText } from '../src/lib/autoRestart.js'
import { issueText } from '../src/lib/systemHealth.js'

const NOW = Date.parse('2026-11-23T07:00:00Z')
const camera = (extra = {}) => ({ always_on: true, auto_restart_at: '2026-11-23T07:06:30Z', ...extra })

test('a 24/7 camera that is backing off says when it starts again', () => {
  const text = autoRestartText(camera(), false, NOW)
  assert.match(text, /kết thúc sớm/)
  assert.match(text, /khoảng 7 phút nữa/)
  assert.match(text, /lúc \d\d:\d\d \(/)
})

test('no restart notice while running, off 24/7, without a time, or once the time has passed', () => {
  assert.equal(autoRestartText(camera(), true, NOW), null)
  assert.equal(autoRestartText(camera({ always_on: false }), false, NOW), null)
  assert.equal(autoRestartText(camera({ auto_restart_at: null }), false, NOW), null)
  assert.equal(autoRestartText(camera({ auto_restart_at: '2026-11-23T06:59:00Z' }), false, NOW), null)
  assert.equal(autoRestartText(null, false, NOW), null)
})

test('the alert banner explains a forgotten restart or build', () => {
  const issue = (code, extra = {}) => ({ code, severity: 'warning', subject: null, detail: null, since: null, ...extra })
  assert.deepEqual(issueText(issue('RESTART_NEEDED', { subject: 'api' }), NOW), {
    title: 'API đang chạy code cũ',
    detail: 'Bản build mới trên máy chưa được dùng. Chạy start-all.cmd -Restart để áp dụng.',
  })
  const worker = issueText(issue('RESTART_NEEDED', { subject: 'worker', since: '2026-11-23T05:00:00Z' }), NOW)
  assert.equal(worker.title, 'Worker nhận diện đang chạy code cũ')
  assert.equal(worker.detail, 'Worker khởi động 2 giờ trước, sau đó code nhận diện trên máy đã đổi. Chạy start-all.cmd -Restart để áp dụng.')
  const build = issueText(issue('BUILD_NEEDED', { since: '2026-11-23T06:30:00Z' }), NOW)
  assert.equal(build.title, 'Code backend đã đổi nhưng chưa build')
  assert.match(build.detail, /^Mã nguồn được sửa 30 phút trước nhưng chưa được build\./)
})

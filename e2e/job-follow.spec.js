// UI regression coverage with mocked APIs: never uploads to or creates jobs on the real backend.
import { test, expect } from '@playwright/test'

const firstId = 'a'.repeat(32)
const nextId = 'b'.repeat(32)
const failedId = 'c'.repeat(32)
const job = (id, name, status = 'running') => ({
  id, media_id: `media-${id}`, media_original_name: name, media_type: 'video',
  status, stage: status === 'failed' ? 'failed' : 'detection_tracking',
  created_at: new Date().toISOString(), started_at: new Date().toISOString(),
  progress: { step: 'tracking', decoded_frames: 40, expected_frames: 100, sampled_frames: 10, candidates: 2 },
  ...(status === 'failed' ? { error_code: 'PIPELINE_FAILED', error_message: 'Lỗi pipeline thử nghiệm' } : {}),
})

async function mockApi(page) {
  const calls = { created: 0, results: 0 }
  const jobs = [job(firstId, 'first.mp4'), job(nextId, 'second.mp4'), job(failedId, 'failed.mp4', 'failed')]
  await page.addInitScript(() => {
    localStorage.setItem('vais_forensic_auth_session', JSON.stringify({
      token: 'test-session', expiresAt: Date.now() + 3600000,
      user: { id: 'test-user', role: 'user', name: 'Test' },
    }))
  })
  await page.route('**/health/ready', (route) => route.fulfill({ json: { status: 'ok' } }))
  await page.route('**/api/v2/**', async (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname.replace('/api/v2', '')
    const post = route.request().method() === 'POST'
    if (path === '/auth/asset-token') return route.fulfill({ json: { asset_token: 'test-asset', expires_at: new Date(Date.now() + 3600000).toISOString() } })
    if (path === '/pipelines') return route.fulfill({ json: { items: [{ id: 'pipeline', name: 'Test pipeline', ready: true, task: 'recognize' }] } })
    if (path === '/media' && post) return route.fulfill({ json: { id: `media-${nextId}`, original_name: 'upload.mp4' } })
    if (path === '/recognition-jobs' && post) {
      calls.created++
      return route.fulfill({ status: 202, json: { job_id: nextId, status: 'queued' } })
    }
    if (path === '/recognition-jobs') return route.fulfill({ json: {
      items: url.searchParams.get('status') === 'succeeded' ? [] : jobs, total: jobs.length,
    } })
    if (path.endsWith('/results')) { calls.results++; return route.fulfill({ status: 409, json: { detail: 'Job not finished' } }) }
    const found = jobs.find((item) => path === `/recognition-jobs/${item.id}`)
    if (found) {
      if (calls.pauseId === found.id) {
        await new Promise((done) => { calls.release = done })
      }
      return route.fulfill({ json: found })
    }
    if (path.startsWith('/recognition-jobs/')) return route.fulfill({ status: 404, json: { detail: 'Job not found' } })
    if (path.endsWith('/content')) return route.fulfill({ status: 204 })
    return route.fulfill({ json: { items: [], total: 0 } })
  })
  return calls
}

async function mockLongVideo(page, { repeatedPlate = false } = {}) {
  await mockApi(page)
  const meta = job(nextId, 'long-video.mp4', 'succeeded')
  const items = Array.from({ length: 500 }, (_, index) => ({
    id: (index + 1).toString(16).padStart(32, '0'), media_id: meta.media_id, job_id: meta.id,
    media_type: 'video', media_original_name: meta.media_original_name, origin: 'upload',
    effective_text: index === 499 || (repeatedPlate && index < 6) ? 'XYZ9999' : 'ABC1234',
    start_seconds: index * 10, end_seconds: index * 10 + 2, machine_status: 'readable',
    review_status: 'pending',
  }))
  const offsets = []
  let detailRequests = 0
  await page.route(`**/api/v2/recognition-jobs/${nextId}`, (route) => route.fulfill({ json: meta }))
  await page.route(`**/api/v2/recognition-jobs/${nextId}/results?*`, (route) => {
    const params = new URL(route.request().url()).searchParams
    const limit = Number(params.get('limit'))
    const offset = Number(params.get('offset'))
    offsets.push(offset)
    return route.fulfill({ json: { total: items.length, limit, offset, items: items.slice(offset, offset + limit) } })
  })
  await page.route('**/api/v2/recognition-results?*', (route) => route.fulfill({ json: { items: [items.at(-1)], total: 1 } }))
  await page.route('**/api/v2/recognition-results/*', (route) => {
    detailRequests++
    return route.fulfill({ json: { detections: [], predictions: [] } })
  })
  return { items, offsets, detailRequests: () => detailRequests }
}

test('search waits for all pages and prefers a last-page match over the same plate in another video', async ({ page }) => {
  const calls = await mockLongVideo(page)
  let releaseLastPage
  await page.route(`**/api/v2/recognition-jobs/${nextId}/results?*offset=400`, async (route) => {
    await new Promise((resolve) => { releaseLastPage = resolve })
    return route.fallback()
  })
  let globalRequests = 0
  await page.route('**/api/v2/recognition-results?*', (route) => {
    globalRequests++
    return route.fulfill({ json: { items: [{ job_id: firstId, effective_text: 'XYZ9999' }], total: 1 } })
  })
  await page.goto(`/search?job=${nextId}`)
  const results = page.getByRole('complementary', { name: 'Kết quả trong video' })
  const find = page.getByRole('button', { name: 'Tìm', exact: true })
  await expect.poll(() => typeof releaseLastPage).toBe('function')
  await page.getByLabel('Biển số cần tìm').fill('xyz-9999')
  await expect(find).toBeDisabled()
  releaseLastPage()
  await expect(results.getByRole('heading')).toContainText('5/500')
  await find.click()
  await expect(results.locator('li[aria-current="true"]')).toContainText('XYZ9999')
  await expect(results.locator('li[aria-current="true"]')).toContainText('Khớp')
  await expect(page).toHaveURL(new RegExp(`job=${nextId}`))
  expect(globalRequests).toBe(0)
  expect(calls.offsets).toContain(400)
  expect(calls.detailRequests()).toBeLessThan(5)
})

test('opening a stored result focuses its exact late appearance even when earlier plates match', async ({ page }) => {
  await mockLongVideo(page, { repeatedPlate: true })
  await page.goto('/results?plate=XYZ9999')
  const watch = page.getByRole('button', { name: /Xem video từ/ })
  if (!(await watch.isVisible())) await page.getByRole('row').filter({ hasText: 'XYZ9999' }).click()
  await watch.click()
  const results = page.getByRole('complementary', { name: 'Kết quả trong video' })
  await expect(results.locator('li[aria-current="true"]')).toContainText('XYZ9999')
  await expect(results.locator('li[aria-current="true"]')).toContainText('1:23:10')
})

test('discarded OCR text cannot win a local search, including immediately after review', async ({ page }) => {
  const { items } = await mockLongVideo(page)
  for (const [index, status] of [[497, 'rejected'], [498, 'unreadable']]) {
    Object.assign(items[index], { machine_text: 'XYZ9999', effective_text: null, review_status: status })
  }
  const otherVideo = job(firstId, 'other.mp4', 'succeeded')
  const valid = { ...items[499], job_id: firstId, media_id: otherVideo.media_id, id: 'd'.repeat(32), media_original_name: otherVideo.media_original_name }
  await page.route(`**/api/v2/recognition-jobs/${firstId}`, (route) => route.fulfill({ json: otherVideo }))
  await page.route(`**/api/v2/recognition-jobs/${firstId}/results?*`, (route) => route.fulfill({ json: { items: [valid], total: 1 } }))
  await page.route('**/api/v2/recognition-results?*', (route) => route.fulfill({ json: { items: [valid], total: 1 } }))
  await page.route(`**/api/v2/recognition-results/${items[499].id}/reviews`, (route) => route.fulfill({ json: { revision: 1 } }))

  await page.goto(`/search?job=${nextId}`)
  const results = page.getByRole('complementary', { name: 'Kết quả trong video' })
  await expect(results.getByRole('heading')).toContainText('5/500')
  const find = page.getByRole('button', { name: 'Tìm', exact: true })
  await page.getByLabel('Biển số cần tìm').fill('XYZ9999')
  await find.click()
  const selected = results.locator('li[aria-current="true"]')
  await expect(selected).toContainText('1:23:10')
  await selected.getByRole('button', { name: 'Duyệt', exact: true }).click()
  await page.getByRole('button', { name: 'Loại bỏ', exact: true }).click()
  await expect(selected).toContainText('Loại bỏ')
  await expect(selected).not.toContainText('XYZ9999')
  await expect(selected.getByText('Khớp', { exact: true })).toHaveCount(0)
  await find.click()
  await expect(page).toHaveURL(new RegExp(`job=${firstId}`))
  await expect(selected).toContainText('XYZ9999')
})

test('a partial cross-video search does not report a successful jump', async ({ page }) => {
  await mockLongVideo(page)
  await page.route(`**/api/v2/recognition-jobs/${nextId}/results?*`, (route) => {
    if (new URL(route.request().url()).searchParams.get('offset') === '0') return route.fallback()
    return route.fulfill({ json: { items: [], total: 500 } })
  })
  await page.goto('/search')
  await page.getByLabel('Biển số cần tìm').fill('XYZ9999')
  await page.getByRole('button', { name: 'Tìm', exact: true }).click()
  await expect(page.getByText('Không tải đủ kết quả của tác vụ. Vui lòng mở lại video.')).toBeVisible()
  await expect(page.getByText(/Đã chuyển tới lúc xe xuất hiện/)).toHaveCount(0)
  await expect(page.getByRole('complementary', { name: 'Kết quả trong video' })).toHaveCount(0)
})

test('a global search completed after selecting a different job keeps the new selection', async ({ page }) => {
  await mockLongVideo(page)
  let releaseSearch
  await page.route('**/api/v2/recognition-results?*', async (route) => {
    await new Promise((resolve) => { releaseSearch = resolve })
    return route.fulfill({ json: { items: [{ job_id: firstId, effective_text: 'QRS3333' }], total: 1 } })
  })
  await page.goto(`/search?job=${nextId}`)
  await expect(page.getByRole('heading', { name: /Xe trong video/ })).toContainText('5/500')
  await page.getByLabel('Biển số cần tìm').fill('QRS3333')
  await page.getByRole('button', { name: 'Tìm', exact: true }).click()
  await expect.poll(() => typeof releaseSearch).toBe('function')
  await page.getByRole('button', { name: 'Tác vụ', exact: true }).click()
  await page.locator('li').filter({ hasText: 'failed.mp4' }).getByRole('button', { name: 'Xem lỗi', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`job=${failedId}`))
  const response = page.waitForResponse((res) => new URL(res.url()).pathname.endsWith('/recognition-results'))
  releaseSearch()
  await (await response).finished()
  await expect(page.getByText('Xử lý thất bại', { exact: true })).toBeVisible()
  await expect(page).toHaveURL(new RegExp(`job=${failedId}`))
})

test('a direct link resumes a running job after reload without creating jobs or requesting results', async ({ page }) => {
  const calls = await mockApi(page)
  await page.goto(`/search?job=${firstId}`)
  await expect(page.getByText('Đang phát hiện và bám vết · 40%')).toBeVisible()
  await expect(page.locator('code', { hasText: firstId }).first()).toBeVisible()
  await page.reload()
  await expect(page.getByText('Đang phát hiện và bám vết · 40%')).toBeVisible()
  expect(calls.created).toBe(0)
  expect(calls.results).toBe(0)
})

test('upload creates one job and gives it a persistent URL', async ({ page }) => {
  const calls = await mockApi(page)
  await page.goto('/search')
  await expect(page.getByRole('button', { name: 'Tác vụ', exact: true })).toBeVisible()
  await page.locator('#search-file').setInputFiles({ name: 'upload.mp4', mimeType: 'video/mp4', buffer: Buffer.from('mock video') })
  await expect(page).toHaveURL(new RegExp(`job=${nextId}`))
  await expect(page.getByText('Đang phát hiện và bám vết · 40%')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Đang phát hiện và bám vết · 40%')).toBeVisible()
  expect(calls.created).toBe(1)
  expect(calls.results).toBe(0)
})

test('a delayed poll from the previous job cannot replace the selected job', async ({ page }) => {
  const calls = await mockApi(page)
  await page.goto(`/search?job=${firstId}`)
  await expect(page.getByText('Đang phát hiện và bám vết · 40%')).toBeVisible()
  calls.pauseId = firstId
  await expect.poll(() => typeof calls.release).toBe('function')
  await page.getByRole('button', { name: 'Tác vụ', exact: true }).click()
  await page.locator('li').filter({ hasText: 'second.mp4' }).getByRole('button', { name: 'Theo dõi', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`job=${nextId}`))
  const oldResponse = page.waitForResponse((response) => new URL(response.url()).pathname.endsWith(`/recognition-jobs/${firstId}`))
  calls.pauseId = null
  calls.release()
  await oldResponse
  await expect(page.locator('code', { hasText: nextId }).first()).toBeVisible()
  await expect(page.locator('code', { hasText: firstId })).toHaveCount(0)
  expect(calls.created).toBe(0)
})

test('job history opens running and failed jobs, and copy actions identify the selected job on mobile', async ({ page, context }) => {
  const calls = await mockApi(page)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/manage/media?tab=jobs')
  await page.locator('li').filter({ hasText: 'second.mp4' }).getByRole('button', { name: 'Theo dõi', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`job=${nextId}`))
  await expect(page.getByText('Đang phát hiện và bám vết · 40%')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Sao chép liên kết', exact: true }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(`job=${nextId}`)
  await page.getByText('Theo dõi trên máy backend', { exact: true }).click()
  await page.getByRole('button', { name: 'Sao chép lệnh', exact: true }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(`npm run job -- --id ${nextId} --watch`)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
  await page.screenshot({ path: 'e2e/.results/job-follow-mobile.png', fullPage: true })
  await page.getByRole('button', { name: 'Tác vụ', exact: true }).click()
  await page.locator('li').filter({ hasText: 'failed.mp4' }).getByRole('button', { name: 'Xem lỗi', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`job=${failedId}`))
  await expect(page.getByText('Xử lý thất bại', { exact: true })).toBeVisible()
  await expect(page.getByText('Mã lỗi: PIPELINE_FAILED')).toBeVisible()
  expect(calls.created).toBe(0)
  expect(calls.results).toBe(0)
})

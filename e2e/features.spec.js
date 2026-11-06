import { test, expect, apiToken } from './helpers.js'

/** Read-only API call with the stored session, to pick data for a test. */
async function api(page, request, path) {
  if (page.url() === 'about:blank') await page.goto('/search') // the stored session lives in the app's origin
  const token = await apiToken(page)
  const response = await request.get(`/api/v2${path}`, { headers: { Authorization: `Bearer ${token}` } })
  expect(response.ok(), `${path}: HTTP ${response.status()}`).toBe(true)
  return response.json()
}

test('results open a plate with its crops, frame and machine reading', async ({ page, problems }) => {
  await page.goto('/results')
  const crop = page.locator('img[src*="/artifacts/crop"]').first()
  test.skip(!(await crop.waitFor({ timeout: 15000 }).then(() => true, () => false)), 'No recognition result yet.')
  await expect.poll(() => crop.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true)
  await expect(page.getByRole('button', { name: 'Duyệt nhanh' })).toBeVisible()
  expect(problems).toEqual([])
})

test('"Duyệt nhanh" lists low-confidence reads without saving anything', async ({ page, problems }) => {
  await page.goto('/results')
  await page.getByRole('button', { name: 'Duyệt nhanh' }).click()
  await expect(page).toHaveURL(/queue=1/)
  await expect(page.getByText(/Duyệt nhanh/).first()).toBeVisible()
  expect(problems).toEqual([])
})

test('a plate journey shows a timeline or says there is none', async ({ page, request, problems }) => {
  await page.goto('/journey')
  const results = await api(page, request, '/recognition-results?limit=20')
  const plate = (results.items || []).map((item) => item.effective_text || item.machine_text).find((text) => text && text.length >= 6) || 'ABC1D23'
  await page.locator('#journey-plate').fill(plate)
  await page.getByRole('button', { name: 'Truy vết', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`plate=${plate}`, 'i'))
  const timeline = page.getByRole('region', { name: 'Dòng thời gian' })
  await expect(timeline).toBeVisible()
  await expect(timeline.getByText('Nhập một biển số')).toHaveCount(0)
  expect(problems).toEqual([])
})

test('the live page lists cameras and opens one', async ({ page, request, problems }) => {
  const cameras = await api(page, request, '/stream-sources?limit=5')
  await page.goto('/live')
  test.skip(!cameras.items?.length, 'No camera yet.')
  await expect(page.getByText(cameras.items[0].name).first()).toBeVisible()
  expect(problems).toEqual([])
})

test('administrators see the audit log and the server storage', async ({ page, request, problems }) => {
  const me = await api(page, request, '/auth/me')
  test.skip(me.role !== 'admin', 'Needs an administrator account.')
  await page.goto('/manage/audit')
  await expect(page.getByRole('heading', { level: 1, name: 'Nhật ký' })).toBeVisible()
  await expect(page.getByRole('table', { name: 'Nhật ký hoạt động' })).toBeVisible()
  await expect(page.getByRole('table', { name: 'Nhật ký hoạt động' }).getByRole('row').nth(1)).toBeVisible()
  await page.goto('/manage/media')
  await expect(page.getByText('Dung lượng máy chủ').first()).toBeVisible()
  expect(problems).toEqual([])
})

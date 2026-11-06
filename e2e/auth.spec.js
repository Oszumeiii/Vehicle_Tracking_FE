import { test, expect, account } from './helpers.js'

// These tests sign in on their own (empty storage), so signing out does not end the shared session.
test.use({ storageState: { cookies: [], origins: [] } })

test('a wrong password shows an error and stays on the sign-in page', async ({ page }) => {
  await page.goto('/results')
  await expect(page).toHaveURL(/\/login/)
  await page.fill('input[type="email"]', 'nobody-e2e@example.test')
  await page.fill('input[type="password"]', 'not-the-password')
  await page.click('button[type="submit"]')
  await expect(page.getByRole('alert').first()).toBeVisible()
  await expect(page).toHaveURL(/\/login/)
})

test('image links use a signed asset token that ends when signing out', async ({ page, request }) => {
  await page.goto('/login')
  await page.fill('input[type="email"]', account.email)
  await page.fill('input[type="password"]', account.password)
  await page.click('button[type="submit"]')
  await page.waitForURL((url) => !url.pathname.startsWith('/login'))

  await page.goto('/results')
  const image = page.locator('img[src*="/artifacts/crop"]').first()
  test.skip(!(await image.waitFor({ timeout: 15000 }).then(() => true, () => false)), 'No recognition result with a crop yet.')
  const src = await image.getAttribute('src')
  expect(src).toMatch(/[?&]asset_token=[0-9a-f]{32}\.\d{10}\./)
  expect(src).not.toMatch(/[?&]token=/)
  await expect.poll(() => image.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true)
  const absolute = new URL(src, page.url()).toString()
  expect((await request.get(absolute)).status()).toBe(200)
  expect((await request.get(absolute.replace(/[?&]asset_token=[^&]+/, ''))).status()).toBe(401)

  await page.getByRole('button', { name: 'Đăng xuất' }).first().click()
  await expect(page).toHaveURL(/\/login/)
  await expect.poll(async () => (await request.get(absolute)).status()).toBe(401)
})

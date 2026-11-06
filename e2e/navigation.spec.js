import { test, expect, overflowsSideways } from './helpers.js'

// "Quản lý" opens its first section, whose name is the page heading.
const PAGES = [
  { path: '/search', link: 'Tra cứu video', heading: 'Tra cứu video' },
  { path: '/live', link: 'Camera live', heading: 'Camera live' },
  { path: '/results', link: 'Kết quả', heading: 'Kết quả' },
  { path: '/journey', link: 'Hành trình', heading: 'Hành trình' },
  { path: '/manage', link: 'Quản lý', heading: /Gán nhãn|Video & tác vụ|Cài đặt/ },
]

// Pages keep live connections open (SSE, polling), so "network idle" never comes: wait for the
// heading, then a moment for the first data requests to answer.
async function settle(page, heading) {
  await expect(page.getByRole('heading', { level: 1, name: heading }).first()).toBeVisible()
  await page.waitForTimeout(1500)
}

test('the five menu items open their pages without errors', async ({ page, problems }) => {
  await page.goto('/search')
  for (const item of PAGES) {
    await page.getByRole('navigation').getByRole('link', { name: item.link }).first().click()
    await expect(page).toHaveURL(new RegExp(item.path))
    await settle(page, item.heading)
  }
  expect(problems).toEqual([])
})

test('pages fit a 390 px phone screen', async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const item of PAGES) {
    await page.goto(item.path)
    await settle(page, item.heading)
    expect(await overflowsSideways(page), `${item.path} scrolls sideways`).toBe(false)
  }
  expect(problems).toEqual([])
})

test('old links still open the merged pages', async ({ page }) => {
  await page.goto('/vehicles')
  await expect(page).toHaveURL(/\/results\?view=plates/)
})

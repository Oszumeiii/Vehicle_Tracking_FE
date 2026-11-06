import { mkdirSync, writeFileSync } from 'node:fs'
import { test as setup, expect } from '@playwright/test'
import { account, STATE } from './helpers.js'

setup('sign in once and keep the session for the other tests', async ({ page }) => {
  mkdirSync('e2e/.auth', { recursive: true })
  if (!account) {
    writeFileSync(STATE, JSON.stringify({ cookies: [], origins: [] }))
    setup.skip(true, 'Set E2E_EMAIL and E2E_PASSWORD (see e2e/README.md).')
  }
  await page.goto('/login')
  await page.fill('input[type="email"]', account.email)
  await page.fill('input[type="password"]', account.password)
  await page.click('button[type="submit"]')
  await page.waitForURL((url) => !url.pathname.startsWith('/login'))
  await expect(page.getByRole('button', { name: 'Đăng xuất' }).first()).toBeVisible()
  // "Ghi nhớ trên thiết bị này" is on by default, so the session is in localStorage.
  await page.context().storageState({ path: STATE })
})

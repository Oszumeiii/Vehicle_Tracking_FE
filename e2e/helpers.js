import { test as base, expect } from '@playwright/test'

export const STATE = 'e2e/.auth/state.json'
export const account =
  process.env.E2E_EMAIL && process.env.E2E_PASSWORD ? { email: process.env.E2E_EMAIL, password: process.env.E2E_PASSWORD } : null

/**
 * `page` that records problems while a test runs: page errors, console errors, HTTP errors from
 * the backend (expired keyframes excepted) and any URL carrying the bearer token. `problems` must stay empty.
 */
export const test = base.extend({
  // Every test needs the account: skip them all when it is not configured.
  // Playwright reads the fixtures a fixture needs from this destructuring, so it must stay.
  // oxlint-disable-next-line no-empty-pattern
  needsAccount: [async ({}, provide, testInfo) => {
    testInfo.skip(!account, 'Set E2E_EMAIL and E2E_PASSWORD (see e2e/README.md).')
    await provide()
  }, { auto: true }],
  problems: async ({ page }, provide) => {
    const problems = []
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message.slice(0, 200)}`))
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console: ${message.text().slice(0, 200)}`)
    })
    page.on('request', (request) => {
      if (/[?&]token=/.test(request.url())) problems.push(`bearer token in URL: ${request.url().split('?')[0]}`)
    })
    page.on('response', (response) => {
      const url = response.url()
      // Keyframes are deleted after the camera's retention (24 h by default): a 404 there is expected.
      const expired = response.status() === 404 && /\/artifacts\/frame/.test(url)
      if (response.status() >= 400 && url.includes('/api/') && !expired) {
        problems.push(`HTTP ${response.status()} ${response.request().method()} ${url.split('?')[0]}`)
      }
    })
    await provide(problems)
  },
})

export { expect }

/** True when the page scrolls sideways (content wider than the viewport). */
export const overflowsSideways = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

/** Bearer token of the stored session, for read-only API calls that prepare a test. */
export async function apiToken(page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem('vais_forensic_auth_session') || sessionStorage.getItem('vais_forensic_auth_session')
    return raw ? JSON.parse(raw).token : null
  })
}

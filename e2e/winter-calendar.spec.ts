import { expect, type Page } from '@playwright/test'

import { test } from './helpers/test'

import { APPEARANCE_COOKIE_KEY, EAppearance } from '@/constants/theme.constants'

interface LocalCalendar {
  timezoneId: string
  winterOffset: string
}

interface DirectEntry {
  date: string
  appearance: EAppearance
  cookie?: string
}

/** Exercise opposite UTC dates and both hemispheres' winter daylight-saving offsets. */
const CALENDARS: LocalCalendar[] = [
  { timezoneId: 'America/Los_Angeles', winterOffset: '-08:00' },
  { timezoneId: 'Pacific/Auckland', winterOffset: '+13:00' },
]

/** Cover a fresh winter, its saved opt-out and the first instant outside winter. */
const DIRECT_ENTRIES: DirectEntry[] = [
  { date: '2027-12-01T00:00:01', appearance: EAppearance.winter },
  { date: '2027-12-01T00:00:01', appearance: EAppearance.original, cookie: 'original-2027' },
  { date: '2028-03-01T00:00:01', appearance: EAppearance.original },
]

/** Check CSS and the hydrated control together so their calendars cannot diverge. */
async function expectAppearance(page: Page, appearance: EAppearance, hasSwitch: boolean) {
  await expect(page.locator('html')).toHaveAttribute('data-appearance', appearance)
  const toggle = page.getByTestId('appearance-toggle-switch')
  if (hasSwitch) {
    await expect(toggle).toBeEnabled()
    await expect(toggle).toHaveAttribute('aria-checked', String(appearance === EAppearance.winter))
  } else {
    await expect(toggle).toHaveCount(0)
  }
}

for (const { timezoneId, winterOffset } of CALENDARS) {
  test.describe(`winter calendar in ${timezoneId}`, () => {
    test.use({ timezoneId, contextOptions: { reducedMotion: 'reduce' } })

    // Calendar logic needs two zones, while existing visual suites retain the browser matrix.
    test.beforeEach(async ({}, testInfo) => {
      test.skip(testInfo.project.name !== 'chromium', 'Calendar coverage uses one desktop profile.')
    })

    for (const { date, appearance, cookie } of DIRECT_ENTRIES) {
      test(`resolves ${date} with ${cookie ?? 'no cookie'} before hydration`, async ({
        page,
        context,
        baseURL,
      }) => {
        await page.clock.setFixedTime(new Date(`${date}${winterOffset}`))
        if (cookie) {
          if (!baseURL) throw new Error('Expected an application origin for the winter preference.')
          await context.addCookies([{ name: APPEARANCE_COOKIE_KEY, value: cookie, url: baseURL }])
        }
        // Leave inline bootstrap intact while denying React every external script.
        await page.route('**/*', (route) =>
          route.request().resourceType() === 'script' ? route.abort() : route.continue(),
        )
        await page.goto('/articles', { waitUntil: 'domcontentloaded' })
        await expect(page.locator('html')).toHaveAttribute('data-appearance', appearance)
        await expect(page.getByTestId('appearance-toggle-switch')).toHaveCount(0)
      })
    }

    test('enters winter at local December midnight while open', async ({ page }) => {
      const before = new Date(`2027-11-30T23:59:55${winterOffset}`)
      await page.clock.install({ time: new Date(before.getTime() - 60_000) })
      await page.clock.pauseAt(before)
      await page.goto('/articles')
      await page.clock.runFor(100)
      await expectAppearance(page, EAppearance.original, false)

      await page.clock.runFor(5_000)
      await expectAppearance(page, EAppearance.winter, true)
    })

    test('keeps leap day in winter and leaves at local March midnight', async ({ page }) => {
      const before = new Date(`2028-02-28T23:59:55${winterOffset}`)
      await page.clock.install({ time: new Date(before.getTime() - 60_000) })
      await page.clock.pauseAt(before)
      await page.goto('/articles')
      await page.clock.runFor(100)
      await expectAppearance(page, EAppearance.winter, true)
      await page.clock.runFor(5_000)
      expect(await page.evaluate(() => new Date().getDate())).toBe(29)
      await expectAppearance(page, EAppearance.winter, true)

      await page.clock.setSystemTime(new Date(`2028-02-29T23:59:55${winterOffset}`))
      await page.evaluate(() => window.dispatchEvent(new Event('focus')))
      await page.clock.runFor(5_000)
      await expectAppearance(page, EAppearance.original, false)
    })

    test('keeps all public route variants original without a switch in summer', async ({
      page,
    }) => {
      await page.clock.setFixedTime(new Date('2028-07-15T12:00:00Z'))
      for (const route of [
        '/',
        '/articles',
        '/articles/ai-boilerplate-senior-engineers',
        '/articles/two-states-are-enough',
        '/calendar-missing',
        '/articles/calendar-missing',
      ]) {
        await page.goto(`${route}?lang=en`)
        await expectAppearance(page, EAppearance.original, false)
      }
    })

    test('stores only this winter opt-out and ignores it after the next December and reload', async ({
      page,
      context,
    }) => {
      const winterDate = new Date(`2027-12-15T12:00:00${winterOffset}`)
      await page.clock.setFixedTime(winterDate)
      await page.goto('/articles')
      await expectAppearance(page, EAppearance.winter, true)
      const beforeOptOut = Date.now() / 1_000
      await page.getByTestId('appearance-toggle-switch').click()
      await expectAppearance(page, EAppearance.original, true)
      const cookie = (await context.cookies()).find(({ name }) => name === APPEARANCE_COOKIE_KEY)
      expect(cookie?.value).toBe('original-2027')
      // Native cookie expiry follows the OS clock, unlike the page's simulated Date.
      const remainingWinter =
        (new Date(`2028-03-01T00:00:00${winterOffset}`).getTime() - winterDate.getTime()) / 1_000
      expect(cookie?.expires).toBeGreaterThanOrEqual(beforeOptOut + remainingWinter - 1)
      expect(cookie?.expires).toBeLessThanOrEqual(Date.now() / 1_000 + remainingWinter + 1)
      await page.goto('/articles/two-states-are-enough')
      await expectAppearance(page, EAppearance.original, true)
      await page.reload()
      await expectAppearance(page, EAppearance.original, true)

      await page.getByTestId('appearance-toggle-switch').click()
      await expectAppearance(page, EAppearance.winter, true)
      expect(
        (await context.cookies()).find(({ name }) => name === APPEARANCE_COOKIE_KEY),
      ).toBeUndefined()
      await page.getByTestId('appearance-toggle-switch').click()
      await expectAppearance(page, EAppearance.original, true)

      await page.clock.setFixedTime(new Date(`2028-12-01T00:00:01${winterOffset}`))
      await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
      await expectAppearance(page, EAppearance.winter, true)
      await page.reload()
      await expectAppearance(page, EAppearance.winter, true)
    })

    test('rechecks suspended dates on pageshow, focus and visibility changes', async ({ page }) => {
      const before = new Date(`2027-11-30T12:00:00${winterOffset}`)
      await page.clock.install({ time: new Date(before.getTime() - 60_000) })
      await page.clock.pauseAt(before)
      await page.goto('/articles')
      await page.clock.runFor(100)
      await expectAppearance(page, EAppearance.original, false)

      await page.clock.setSystemTime(new Date(`2027-12-01T12:00:00${winterOffset}`))
      await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
      await expectAppearance(page, EAppearance.winter, true)
      await page.clock.setSystemTime(new Date(`2028-03-01T12:00:00${winterOffset}`))
      await page.evaluate(() => window.dispatchEvent(new Event('focus')))
      await expectAppearance(page, EAppearance.original, false)
      await page.clock.setSystemTime(new Date(`2028-12-01T12:00:00${winterOffset}`))
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
      await expectAppearance(page, EAppearance.winter, true)
    })
  })
}

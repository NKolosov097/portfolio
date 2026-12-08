import { test as base } from '@playwright/test'

/** React keeps streamed Suspense content in these hidden containers until its throttled reveal. */
const STREAMING_CONTAINER = 'div[hidden][id^="S:"]'

/**
 * Navigation resolves before React reveals streamed Suspense content, and for up to a few seconds
 * the page holds a hidden server copy beside the hydrated one, which breaks strict locators.
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    const goto = page.goto.bind(page)
    page.goto = async (url, options) => {
      const response = await goto(url, options)
      await page.waitForFunction(
        (selector) => document.querySelector(selector) === null,
        STREAMING_CONTAINER,
      )
      return response
    }
    await provide(page)
  },
})

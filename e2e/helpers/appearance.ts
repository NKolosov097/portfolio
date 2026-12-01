import { type Page } from '@playwright/test'

/** Match the server's year and birthday-relative age to avoid unrelated text hydration mismatches. */
const RUN_DATE = new Date()

/** Preserve January's birthday boundary; otherwise December retains this year's profile age. */
export const WINTER_DATE = new Date(
  RUN_DATE.getFullYear(),
  RUN_DATE.getMonth() === 0 ? 0 : 11,
  RUN_DATE.getMonth() === 0 ? RUN_DATE.getDate() : 15,
  12,
)

/** January belongs to the winter that began the preceding December. */
export const WINTER_OPT_OUT = `original-${
  WINTER_DATE.getFullYear() - (WINTER_DATE.getMonth() === 0 ? 1 : 0)
}`

/**
 * Shift only the page's advancing `Date` into winter. Playwright's clock also fakes timers and
 * animation frames, and replaying every frame missed during a main-thread stall froze WebKit.
 */
export async function useWinterDate(page: Page) {
  await page.addInitScript((winterTime) => {
    const NativeDate = Date
    const offset = winterTime - NativeDate.now()
    const now = () => NativeDate.now() + offset
    globalThis.Date = new Proxy(NativeDate, {
      construct: (target, args, newTarget) =>
        Reflect.construct(target, args.length > 0 ? args : [now()], newTarget),
      apply: () => new NativeDate(now()).toString(),
      get: (target, key, receiver) => (key === 'now' ? now : Reflect.get(target, key, receiver)),
    })
  }, WINTER_DATE.getTime())
}

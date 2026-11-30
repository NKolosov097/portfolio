import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  APPEARANCE_BOOTSTRAP_SCRIPT,
  APPEARANCE_COOKIE_KEY,
  EAppearance,
  resolveCalendarAppearance,
} from '@/constants/theme.constants'

afterEach(() => {
  vi.useRealTimers()
  document.documentElement.removeAttribute('data-appearance')
})

describe('appearance bootstrap', () => {
  it.each([
    new Date(2026, 10, 30, 23, 59, 59, 999),
    new Date(2026, 11, 1),
    new Date(2027, 0, 1),
    new Date(2027, 1, 28, 23, 59, 59, 999),
    new Date(2027, 2, 1),
    new Date(2027, 11, 1),
    new Date(2028, 1, 29, 23, 59, 59, 999),
    new Date(2028, 2, 1),
  ])('executes the emitted script with the same local calendar at %s', (date) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(date)
    const readCookie = vi.spyOn(document, 'cookie', 'get')

    for (const cookie of [
      undefined,
      'original',
      'halloween',
      'original-2026',
      'original-2027',
      'original-2026junk',
    ]) {
      readCookie.mockReturnValue(
        cookie === undefined ? 'other=value' : `other=value; ${APPEARANCE_COOKIE_KEY}=${cookie}`,
      )
      document.documentElement.dataset.appearance = EAppearance.original

      // Execute the delivered browser source to catch drift from the imported resolver.
      window.eval(APPEARANCE_BOOTSTRAP_SCRIPT)

      expect(document.documentElement.dataset.appearance).toBe(
        resolveCalendarAppearance(date, cookie),
      )
    }
  })

  it('still applies winter when browser cookie access is blocked', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 15))
    vi.spyOn(document, 'cookie', 'get').mockImplementation(() => {
      throw new DOMException('Cookie access denied', 'SecurityError')
    })

    expect(() => window.eval(APPEARANCE_BOOTSTRAP_SCRIPT)).not.toThrow()
    expect(document.documentElement.dataset.appearance).toBe(EAppearance.winter)
  })
})

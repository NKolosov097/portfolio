import { describe, expect, it } from 'vitest'

import {
  EAppearance,
  getWinterSeason,
  resolveCalendarAppearance,
} from '@/constants/theme.constants'

describe('getWinterSeason', () => {
  it.each([2023, 2024, 2026, 2027])('uses local month boundaries throughout %i', (year) => {
    for (let month = 0; month < 12; month += 1) {
      const expected = month === 11 ? year : month < 2 ? year - 1 : null
      expect(getWinterSeason(new Date(year, month, 1))).toBe(expected)
      expect(getWinterSeason(new Date(year, month + 1, 0, 23, 59, 59, 999))).toBe(expected)
    }
  })

  it('includes the complete leap day before leaving winter at local March midnight', () => {
    expect(getWinterSeason(new Date(2024, 1, 29, 23, 59, 59, 999))).toBe(2023)
    expect(getWinterSeason(new Date(2024, 2, 1))).toBeNull()
    expect(getWinterSeason(new Date(2026, 10, 30, 23, 59, 59, 999))).toBeNull()
    expect(getWinterSeason(new Date(2026, 11, 1))).toBe(2026)
  })
})

describe('resolveCalendarAppearance', () => {
  it.each([new Date(2026, 11, 1), new Date(2027, 0, 1), new Date(2027, 1, 28, 23, 59, 59, 999)])(
    'keeps the December opt-out through the same winter at %s',
    (date) => {
      expect(resolveCalendarAppearance(date)).toBe(EAppearance.winter)
      expect(resolveCalendarAppearance(date, 'original-2026')).toBe(EAppearance.original)
    },
  )

  it.each([
    null,
    undefined,
    '',
    'original',
    'winter',
    'halloween',
    'original-2025',
    'original-2027',
    'original-02026',
    'original-2026junk',
    'original-2026 ',
    ' original-2026',
    'winter-2026',
  ])('ignores an unscoped, invalid or other-season preference: %s', (cookie) => {
    expect(resolveCalendarAppearance(new Date(2026, 11, 15), cookie)).toBe(EAppearance.winter)
  })

  it('starts a new winter enabled and leaves the summer original for every preference', () => {
    expect(resolveCalendarAppearance(new Date(2027, 11, 1), 'original-2026')).toBe(
      EAppearance.winter,
    )
    for (const cookie of [undefined, 'original', 'original-2026', 'winter']) {
      expect(resolveCalendarAppearance(new Date(2027, 2, 1), cookie)).toBe(EAppearance.original)
      expect(resolveCalendarAppearance(new Date(2027, 10, 30), cookie)).toBe(EAppearance.original)
    }
  })
})

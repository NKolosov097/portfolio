'use client'

import { PropsWithChildren, useCallback, useLayoutEffect, useRef, useState } from 'react'
import { ThemeContext } from '@gravity-ui/uikit'

import { AppearanceContext } from '@/contexts/appearance'
import {
  APPEARANCE_COOKIE_KEY,
  EAppearance,
  getWinterSeason,
  resolveCalendarAppearance,
  themeProvider,
} from '@/constants/theme.constants'

interface IAppearanceState {
  appearance: EAppearance
  isWinterSeason: boolean
}

interface IManualAppearance {
  season: number
  appearance: EAppearance
}

/** Storage may be blocked without preventing the local winter default. */
function readAppearanceCookie(): string | undefined {
  try {
    return document.cookie
      .split(/;\s*/)
      .find((cookie) => cookie.startsWith(`${APPEARANCE_COOKIE_KEY}=`))
      ?.slice(APPEARANCE_COOKIE_KEY.length + 1)
  } catch {
    return undefined
  }
}

/** Provides the Gravity UI theme and the appearance context, keeping appearance switches in sync. */
export const ThemeProvider = ({ children }: PropsWithChildren) => {
  const [state, setState] = useState<IAppearanceState>({
    appearance: EAppearance.original,
    isWinterSeason: false,
  })
  const manualAppearance = useRef<IManualAppearance | null>(null)

  /** Publish CSS and React changes together, avoiding work when only the timer changes. */
  const applyAppearance = useCallback((appearance: EAppearance, isWinterSeason: boolean) => {
    document.documentElement.dataset.appearance = appearance
    setState((previous) =>
      previous.appearance === appearance && previous.isWinterSeason === isWinterSeason
        ? previous
        : { appearance, isWinterSeason },
    )
  }, [])

  /** Remember only this winter's opt-out; an in-memory choice also works with blocked cookies. */
  const setAppearance = useCallback(
    (next: EAppearance) => {
      const now = new Date()
      const season = getWinterSeason(now)
      if (season === null) {
        applyAppearance(EAppearance.original, false)
        return
      }
      const appearance = next === EAppearance.winter ? EAppearance.winter : EAppearance.original
      manualAppearance.current = { season, appearance }
      applyAppearance(appearance, true)
      const maxAge = Math.ceil((new Date(season + 1, 2, 1).getTime() - now.getTime()) / 1_000)
      try {
        document.cookie =
          appearance === EAppearance.original
            ? `${APPEARANCE_COOKIE_KEY}=original-${season};path=/;max-age=${maxAge};samesite=lax`
            : `${APPEARANCE_COOKIE_KEY}=;path=/;max-age=0;samesite=lax`
        const expectedCookie =
          appearance === EAppearance.original ? `original-${season}` : undefined
        if (readAppearanceCookie() === expectedCookie) manualAppearance.current = null
      } catch {
        // The in-memory selection still applies when browser storage is unavailable.
      }
    },
    [applyAppearance],
  )

  // Preserve server markup during hydration, then update every consumer before the next paint.
  useLayoutEffect(() => {
    let midnightTimeout: number

    /** Recompute after suspended timers, clock changes and local calendar boundaries. */
    const recheck: VoidFunction = () => {
      window.clearTimeout(midnightTimeout)
      const now = new Date()
      const season = getWinterSeason(now)
      const selected = manualAppearance.current
      const appearance =
        season !== null && selected?.season === season
          ? selected.appearance
          : resolveCalendarAppearance(now, readAppearanceCookie())
      applyAppearance(appearance, season !== null)
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      midnightTimeout = window.setTimeout(recheck, nextMidnight.getTime() - now.getTime())
    }

    /** Hidden-page transitions need no work until the page becomes visible again. */
    const onVisibilityChange: VoidFunction = () => {
      if (document.visibilityState === 'visible') recheck()
    }

    recheck()
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pageshow', recheck)
    window.addEventListener('focus', recheck)
    return () => {
      window.clearTimeout(midnightTimeout)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pageshow', recheck)
      window.removeEventListener('focus', recheck)
    }
  }, [applyAppearance])

  return (
    <ThemeContext.Provider value={themeProvider}>
      <AppearanceContext.Provider value={{ ...state, setAppearance }}>
        {children}
      </AppearanceContext.Provider>
    </ThemeContext.Provider>
  )
}

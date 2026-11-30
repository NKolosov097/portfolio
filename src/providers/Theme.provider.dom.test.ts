import { act, createElement, useContext } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'

import { EAppearance } from '@/constants/theme.constants'
import { AppearanceContext } from '@/contexts/appearance'
import { ThemeProvider } from '@/providers/Theme.provider'

// Appearance behavior only needs Gravity's context, so skip importing unrelated UI components.
vi.mock('@gravity-ui/uikit', async () => {
  const { createContext } = await import('react')
  return { ThemeContext: createContext(null) }
})

/** Exposes the provider's real state and manual control without unrelated page components. */
const AppearanceProbe = () => {
  const { appearance, isWinterSeason, setAppearance } = useContext(AppearanceContext)
  return createElement(
    'button',
    {
      'data-season': String(isWinterSeason),
      onClick: () => setAppearance(EAppearance.original),
    },
    appearance,
  )
}

it('keeps a manual choice in memory when cookies are blocked and cleans up scheduled work', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 15, 12))
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.spyOn(document, 'cookie', 'get').mockImplementation(() => {
    throw new DOMException('Cookie access denied', 'SecurityError')
  })
  vi.spyOn(document, 'cookie', 'set').mockImplementation(() => {
    throw new DOMException('Cookie access denied', 'SecurityError')
  })
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  const windowListener = vi.spyOn(window, 'removeEventListener')
  const documentListener = vi.spyOn(document, 'removeEventListener')

  try {
    await act(async () =>
      root.render(createElement(ThemeProvider, null, createElement(AppearanceProbe))),
    )
    const button = host.querySelector('button')
    expect(button?.textContent).toBe(EAppearance.winter)

    await act(async () => button?.click())
    await act(async () => vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1_000))
    await act(async () => {
      window.dispatchEvent(new Event('focus'))
    })

    expect(button?.textContent).toBe(EAppearance.original)
    expect(button?.dataset.season).toBe('true')
    expect(document.documentElement.dataset.appearance).toBe(EAppearance.original)
    expect(vi.getTimerCount()).toBe(1)
  } finally {
    await act(async () => root.unmount())
    host.remove()
    expect(vi.getTimerCount()).toBe(0)
    expect(windowListener).toHaveBeenCalledWith('focus', expect.any(Function))
    expect(windowListener).toHaveBeenCalledWith('pageshow', expect.any(Function))
    expect(documentListener).toHaveBeenCalledWith('visibilitychange', expect.any(Function))
    document.documentElement.removeAttribute('data-appearance')
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})

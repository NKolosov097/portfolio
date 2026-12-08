import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { WinterSnowman } from './WinterSnowman'
import styles from './WinterSnowman.module.css'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: () => 'Throw a snowball' }),
}))

let root: Root
let host: HTMLDivElement
let motion: EventTarget & { matches: boolean }
let held: SVGCircleElement
const screenMatrix = vi.fn<() => Pick<DOMMatrix, 'a' | 'b' | 'c' | 'd' | 'e' | 'f'> | null>()

/** Finds the actual native action so tests exercise its click guard rather than a helper. */
const button = () => {
  const element = host.querySelector<HTMLButtonElement>('[data-testid="winter-snowman-button"]')
  if (!element) throw new Error('Snowman button was not rendered')
  return element
}

/** Reads the body portal independently of the snowman's section. */
const effect = () => document.querySelector<HTMLElement>('[data-testid="snowball-effect"]')

/** Advances sequence timers inside React's update boundary without real-time waits. */
const advance = async (milliseconds: number) => {
  await act(async () => vi.advanceTimersByTime(milliseconds))
}

beforeEach(async () => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  motion = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal('matchMedia', () => motion)
  screenMatrix.mockReturnValue({ a: 1, b: 0, c: 0, d: 1, e: 240, f: 556 })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root.render(createElement(WinterSnowman)))
  const circle = host.querySelector<SVGCircleElement>('[data-testid="snowman-held-snowball"]')
  if (!circle) throw new Error('Snowman hand was not rendered')
  held = circle
  Object.defineProperties(held, {
    cx: { value: { baseVal: { value: 167 } } },
    cy: { value: { baseVal: { value: 51 } } },
    r: { value: { baseVal: { value: 7 } } },
    getScreenCTM: { value: screenMatrix },
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('native activation keeps focus, rejects repeated clicks, measures the raised hand and can replay', async () => {
  const action = button()
  expect(action.type).toBe('button')
  expect(action.disabled).toBe(false)
  expect(action.getAttribute('aria-label')).toBe('Throw a snowball')
  expect(action.title).toBe('Throw a snowball')
  expect(action.tabIndex).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
  action.focus()
  const timersBeforeShot = vi.getTimerCount()

  await act(async () => {
    action.click()
    action.click()
  })
  expect(action.getAttribute('aria-disabled')).toBe('true')
  expect(action.disabled).toBe(false)
  expect(effect()).toBeNull()
  expect(vi.getTimerCount()).toBe(timersBeforeShot + 2)
  expect(screenMatrix).toHaveBeenCalledTimes(1)

  screenMatrix.mockReturnValue({ a: 0.5, b: 0, c: 0, d: 0.5, e: 343.5, f: 541.5 })
  await advance(1_049)
  expect(effect()).toBeNull()
  expect(screenMatrix).toHaveBeenCalledTimes(1)
  await advance(1)
  expect(effect()?.parentElement).toBe(document.body)
  expect(host.querySelector('[data-testid="snowball-effect"]')).toBeNull()
  expect(effect()?.style.getPropertyValue('--origin-x')).toBe('427px')
  expect(effect()?.style.getPropertyValue('--origin-y')).toBe('567px')
  expect(effect()?.style.getPropertyValue('--ball-diameter')).toBe('7px')
  expect(effect()?.style.getPropertyValue('--arrival-scale')).toBe('36')
  expect(screenMatrix).toHaveBeenCalledTimes(2)
  expect(effect()?.getAttribute('aria-hidden')).toBe('true')
  expect(document.querySelectorAll('[data-testid="snowball-flight"]')).toHaveLength(1)
  await act(async () => action.click())
  expect(document.querySelectorAll('[data-testid="snowball-effect"]')).toHaveLength(1)
  expect(vi.getTimerCount()).toBe(1)

  await advance(3_049)
  expect(effect()).not.toBeNull()
  await advance(1)
  expect(effect()).toBeNull()
  expect(action.getAttribute('aria-disabled')).toBe('false')
  expect(document.activeElement).toBe(action)
  expect(vi.getTimerCount()).toBe(0)

  await act(async () => action.click())
  await advance(1_050)
  expect(effect()).not.toBeNull()
})

test.each(['Escape', 'resize', 'motion'] as const)(
  '%s cancels the active effect and permits replay',
  async (event) => {
    button().focus()
    await act(async () => button().click())
    await advance(1_050)
    expect(effect()).not.toBeNull()

    await act(async () => {
      if (event === 'Escape') window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      if (event === 'resize') window.dispatchEvent(new Event('resize'))
      if (event === 'motion') motion.dispatchEvent(new Event('change'))
    })
    expect(effect()).toBeNull()
    expect(button().getAttribute('aria-disabled')).toBe('false')
    expect(document.activeElement).toBe(button())
    expect(vi.getTimerCount()).toBe(0)
    await act(async () => button().click())
    expect(button().getAttribute('aria-disabled')).toBe('true')
  },
)

test.each(['Escape', 'resize', 'motion'] as const)(
  '%s during pickup prevents a delayed snowball from appearing',
  async (event) => {
    await act(async () => button().click())
    await advance(480)
    expect(effect()).toBeNull()
    await act(async () => {
      if (event === 'Escape') window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      if (event === 'resize') window.dispatchEvent(new Event('resize'))
      if (event === 'motion') motion.dispatchEvent(new Event('change'))
    })
    await advance(5_000)
    expect(effect()).toBeNull()
    expect(button().getAttribute('aria-disabled')).toBe('false')
    expect(
      host.querySelector('[data-testid="winter-snowman"]')?.classList.contains(styles.scooping),
    ).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  },
)

test.each(['reach', 'pickup', 'flight', 'reduced'] as const)(
  'unmount during %s clears every timer and listener',
  async (phase) => {
    motion.matches = phase === 'reduced'
    const addListener = vi.spyOn(window, 'addEventListener')
    const removeListener = vi.spyOn(window, 'removeEventListener')
    const removeMotionListener = vi.spyOn(motion, 'removeEventListener')
    await act(async () => button().click())
    if (phase === 'pickup') await advance(480)
    if (phase === 'flight') await advance(1_050)
    const keyListener = addListener.mock.calls.find(([type]) => type === 'keydown')?.[1]
    const resizeListener = addListener.mock.calls.find(([type]) => type === 'resize')?.[1]
    expect(keyListener).toBeDefined()
    expect(resizeListener).toBeDefined()

    await act(async () => root.render(null))
    expect(vi.getTimerCount()).toBe(0)
    expect(effect()).toBeNull()
    expect(removeListener).toHaveBeenCalledWith('keydown', keyListener)
    expect(removeListener).toHaveBeenCalledWith('resize', resizeListener)
    expect(removeMotionListener).toHaveBeenCalledWith('change', resizeListener)
    await advance(5_000)
    expect(effect()).toBeNull()
  },
)

test('reduced motion makes a brief stationary mark with no flight or throwing arm', async () => {
  motion.matches = true
  await act(async () => {
    button().click()
    button().click()
  })
  expect(effect()?.dataset.motion).toBe('reduced')
  expect(effect()?.style.getPropertyValue('--origin-x')).toBe('407px')
  expect(effect()?.style.getPropertyValue('--origin-y')).toBe('607px')
  expect(document.querySelector('[data-testid="snowball-flight"]')).toBeNull()
  expect(
    host.querySelector('[data-testid="winter-snowman"]')?.classList.contains(styles.scooping),
  ).toBe(false)
  expect(vi.getTimerCount()).toBe(1)
  await advance(799)
  expect(effect()).not.toBeNull()
  await advance(1)
  expect(effect()).toBeNull()
  expect(button().getAttribute('aria-disabled')).toBe('false')

  await act(async () => button().click())
  expect(effect()?.dataset.motion).toBe('reduced')
})

test('a changed motion preference cancels the flight and is used for the next activation', async () => {
  await act(async () => button().click())
  await advance(1_050)
  await act(async () => {
    motion.matches = true
    motion.dispatchEvent(new Event('change'))
  })
  expect(effect()).toBeNull()
  await act(async () => button().click())
  expect(effect()?.dataset.motion).toBe('reduced')
  expect(document.querySelector('[data-testid="snowball-flight"]')).toBeNull()
})

test('a rotated mobile hand launches with its true circle diameter instead of inflated bounds', async () => {
  await act(async () => button().click())
  const rotation = Math.SQRT1_2 / 2
  screenMatrix.mockReturnValue({
    a: rotation,
    b: rotation,
    c: -rotation,
    d: rotation,
    e: 400,
    f: 560,
  })
  const bounds = vi
    .spyOn(held, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 9.9, 9.9))
  await advance(1_050)
  expect(Number.parseFloat(effect()?.style.getPropertyValue('--origin-x') ?? '')).toBeCloseTo(
    441.012,
  )
  expect(Number.parseFloat(effect()?.style.getPropertyValue('--origin-y') ?? '')).toBeCloseTo(
    637.075,
  )
  expect(Number.parseFloat(effect()?.style.getPropertyValue('--ball-diameter') ?? '')).toBeCloseTo(
    7,
  )
  expect(bounds).not.toHaveBeenCalled()
})

test('an unavailable screen transform does not trap the button behind its single-shot guard', async () => {
  screenMatrix.mockReturnValue(null)
  await act(async () => button().click())
  expect(button().getAttribute('aria-disabled')).toBe('false')
  expect(vi.getTimerCount()).toBe(0)
  screenMatrix.mockReturnValue({ a: 1, b: 0, c: 0, d: 1, e: 240, f: 556 })
  await act(async () => button().click())
  expect(button().getAttribute('aria-disabled')).toBe('true')
})

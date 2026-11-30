import { act, createElement, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi, type Mock } from 'vitest'

import { WinterTree } from './WinterTree'

interface AnimationCall {
  target: Element
  keyframes: Keyframe[] | PropertyIndexedKeyframes | null
  options?: number | KeyframeAnimationOptions
  cancel: Mock<VoidFunction>
}

let root: Root
let host: HTMLDivElement
let hidden: boolean
let motion: EventTarget & { matches: boolean }
let calls: AnimationCall[]
let originalAnimate: PropertyDescriptor | undefined

/** Record native animation targets and cancellation without introducing mock animation timers. */
function animateGift(
  this: Element,
  keyframes: Keyframe[] | PropertyIndexedKeyframes | null,
  options?: number | KeyframeAnimationOptions,
): Animation {
  const cancel = vi.fn<VoidFunction>()
  calls.push({ target: this, keyframes, options, cancel })
  const animation: Pick<Animation, 'cancel'> = { cancel }
  // The component only calls cancel on this native-animation test double.
  return animation as Animation
}

/** Mount after each test has selected its initial eligibility and random inputs. */
async function renderTree(strict = false): Promise<void> {
  await act(async () =>
    root.render(
      strict
        ? createElement(StrictMode, null, createElement(WinterTree))
        : createElement(WinterTree),
    ),
  )
}

/** Advance the single scheduler without real-time waits or animation frames. */
async function advance(milliseconds: number): Promise<void> {
  await act(async () => vi.advanceTimersByTime(milliseconds))
}

/** Read the public native animation duration independently of the profile implementation. */
function duration(call: AnimationCall | undefined): number | undefined {
  const value = typeof call?.options === 'number' ? call.options : call?.options?.duration
  return typeof value === 'number' ? value : undefined
}

beforeEach(async () => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  hidden = false
  calls = []
  motion = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal('matchMedia', () => motion)
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
  originalAnimate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animateGift })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  // Initialize React's async task helper before controlling the component's random draws.
  await act(async () => root.render(null))
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  if (originalAnimate) Object.defineProperty(Element.prototype, 'animate', originalAnimate)
  else Reflect.deleteProperty(Element.prototype, 'animate')
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test.each([
  [0, 0],
  [0, 1],
  [0, 2],
  [1, 0],
  [1, 1],
  [1, 2],
  [2, 0],
  [2, 1],
  [2, 2],
] as const)(
  'gift %i can receive action %i and returns to its exact resting style',
  async (gift, action) => {
    vi.mocked(Math.random)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce((gift + 0.5) / 3)
      .mockReturnValueOnce((action + 0.5) / 3)
    await renderTree()
    expect(calls).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(1)
    await advance(1_599)
    expect(calls).toHaveLength(0)
    await advance(1)
    expect(calls).toHaveLength(action === 0 ? 2 : 1)
    expect(calls[0]?.target.parentElement?.getAttribute('data-winter-gift')).toBe(
      ['red', 'teal', 'gold'][gift],
    )
    expect(duration(calls[0])).toBe([850, 600, 1_100][action])
    const keyframes = calls[0]?.keyframes
    if (!Array.isArray(keyframes)) throw new Error('Expected native keyframe sequence')
    expect(keyframes[0]?.transform).toBe('none')
    expect(keyframes.at(-1)?.transform).toBe('none')
    if (action === 0) {
      expect(calls[1]?.target.hasAttribute('data-gift-shadow')).toBe(true)
      expect(calls[1]?.target.parentElement).toBe(calls[0]?.target.parentElement)
    }
    await advance([850, 600, 1_100][action])
    for (const call of calls) expect(call.cancel).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(1)
  },
)

test('every event draws fresh choices and pause, permits repeats and never overlaps actions', async () => {
  vi.mocked(Math.random)
    .mockReturnValueOnce(0)
    .mockReturnValueOnce(0.1)
    .mockReturnValueOnce(0.8)
    .mockReturnValueOnce(0.5)
    .mockReturnValueOnce(0.8)
    .mockReturnValueOnce(0.4)
    .mockReturnValueOnce(0.25)
    .mockReturnValueOnce(0.8)
    .mockReturnValueOnce(0.4)
  await renderTree()
  await advance(1_600)
  expect(calls).toHaveLength(1)
  expect(calls[0]?.target.parentElement?.getAttribute('data-winter-gift')).toBe('red')
  expect(duration(calls[0])).toBe(1_100)
  await advance(1_099)
  expect(calls).toHaveLength(1)
  expect(calls[0]?.cancel).not.toHaveBeenCalled()
  await advance(1)
  expect(calls[0]?.cancel).toHaveBeenCalledTimes(1)
  await advance(2_899)
  expect(calls).toHaveLength(1)
  await advance(1)
  expect(calls).toHaveLength(2)
  expect(calls[1]?.target.parentElement?.getAttribute('data-winter-gift')).toBe('gold')
  expect(duration(calls[1])).toBe(600)
  await advance(600)
  await advance(2_249)
  expect(calls).toHaveLength(2)
  await advance(1)
  expect(calls).toHaveLength(3)
  expect(calls[2]?.target).toBe(calls[1]?.target)
  expect(calls[2]?.keyframes).toEqual(calls[1]?.keyframes)
  expect(Math.random).toHaveBeenCalledTimes(9)
  expect(vi.getTimerCount()).toBe(1)
})

test.each(['hidden', 'reduced'] as const)(
  '%s cancels active motion and restarts with a fresh pause',
  async (mode) => {
    await renderTree()
    await advance(2_900)
    expect(calls).toHaveLength(1)
    await act(async () => {
      if (mode === 'hidden') {
        hidden = true
        document.dispatchEvent(new Event('visibilitychange'))
      } else {
        motion.matches = true
        motion.dispatchEvent(new Event('change'))
      }
    })
    expect(calls[0]?.cancel).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
    await advance(10_000)
    expect(calls).toHaveLength(1)
    vi.mocked(Math.random).mockReturnValueOnce(0)
    await act(async () => {
      if (mode === 'hidden') {
        hidden = false
        document.dispatchEvent(new Event('visibilitychange'))
      } else {
        motion.matches = false
        motion.dispatchEvent(new Event('change'))
      }
    })
    expect(vi.getTimerCount()).toBe(1)
    await advance(1_599)
    expect(calls).toHaveLength(1)
    await advance(1)
    expect(calls).toHaveLength(2)
  },
)

test.each(['hidden', 'reduced'] as const)(
  '%s initially schedules nothing and cancels a later pending pause',
  async (mode) => {
    hidden = mode === 'hidden'
    motion.matches = mode === 'reduced'
    await renderTree()
    expect(vi.getTimerCount()).toBe(0)
    expect(calls).toHaveLength(0)
    await act(async () => {
      hidden = false
      motion.matches = false
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(vi.getTimerCount()).toBe(1)
    await advance(500)
    await act(async () => {
      if (mode === 'hidden') {
        hidden = true
        document.dispatchEvent(new Event('visibilitychange'))
      } else {
        motion.matches = true
        motion.dispatchEvent(new Event('change'))
      }
    })
    expect(vi.getTimerCount()).toBe(0)
    await advance(10_000)
    expect(calls).toHaveLength(0)
  },
)

test.each(['pause', 'action'] as const)(
  'StrictMode unmount during %s removes all work and listeners',
  async (phase) => {
    const addDocument = vi.spyOn(document, 'addEventListener')
    const removeDocument = vi.spyOn(document, 'removeEventListener')
    const addMotion = vi.spyOn(motion, 'addEventListener')
    const removeMotion = vi.spyOn(motion, 'removeEventListener')
    await renderTree(true)
    expect(vi.getTimerCount()).toBe(1)
    if (phase === 'action') await advance(2_900)
    await act(async () => root.render(null))
    expect(vi.getTimerCount()).toBe(0)
    for (const call of calls) expect(call.cancel).toHaveBeenCalledTimes(1)
    const visibilityListeners = addDocument.mock.calls.filter(
      ([type]) => type === 'visibilitychange',
    )
    expect(visibilityListeners).toHaveLength(2)
    for (const [, listener] of visibilityListeners) {
      expect(removeDocument).toHaveBeenCalledWith('visibilitychange', listener)
    }
    expect(addMotion).toHaveBeenCalledTimes(2)
    for (const [, listener] of addMotion.mock.calls) {
      expect(removeMotion).toHaveBeenCalledWith('change', listener)
    }
    const callCount = calls.length
    await advance(10_000)
    document.dispatchEvent(new Event('visibilitychange'))
    motion.dispatchEvent(new Event('change'))
    expect(calls).toHaveLength(callCount)
    expect(vi.getTimerCount()).toBe(0)
  },
)

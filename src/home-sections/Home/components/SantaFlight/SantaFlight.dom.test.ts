import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { WinterPerformanceStatus } from '../../helpers/winterPerformance'
import { SantaFlight } from './SantaFlight'

const mocked = vi.hoisted(() => ({
  idle: null as VoidFunction | null,
  imported: vi.fn(),
  create: vi.fn(),
  seek: vi.fn(),
  run: vi.fn(),
  dispose: vi.fn(),
  retire: vi.fn(),
  status: 'allowed' as WinterPerformanceStatus,
  listeners: new Set<VoidFunction>(),
  reset: vi.fn(),
  record: vi.fn(),
  block: vi.fn(),
}))

vi.mock('../../helpers/winterPerformance', () => ({
  winterPerformance: {
    get status() {
      return mocked.status
    },
    subscribe: (listener: VoidFunction) => {
      mocked.listeners.add(listener)
      return () => {
        mocked.listeners.delete(listener)
      }
    },
    resetSamples: mocked.reset,
    recordMainFrame: mocked.record,
    block: mocked.block.mockImplementation(() => {
      if (mocked.status === 'blocked') return
      mocked.status = 'blocked'
      for (const listener of mocked.listeners) listener()
    }),
  },
}))

vi.mock('@/helpers/idleCallback', () => ({
  requestIdle: (callback: VoidFunction) => {
    mocked.idle = callback
    return 1
  },
  cancelIdle: vi.fn(),
}))

vi.mock('./santaController', () => {
  mocked.imported()
  return {
    createSantaController: mocked.create.mockImplementation((host: HTMLDivElement) => {
      host.dataset.status = 'loading'
      return {
        seek: mocked.seek,
        setRunning: mocked.run,
        dispose: mocked.dispose,
        retire: mocked.retire,
      }
    }),
  }
})

let intersection: ((visible: boolean) => void) | null = null
let root: Root
let section: HTMLElement
let hidden = false
let frames: Map<number, FrameRequestCallback>
let nextFrame = 0
const motion = Object.assign(new EventTarget(), { matches: false })

/** Allow deterministic observer delivery without observing the portal itself. */
class Observer {
  /** Capture only the eligibility signal consumed by the host. */
  constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
    intersection = (visible) => callback([{ isIntersecting: visible }])
  }
  /** Record the section selected for observation. */
  observe(target: Element): void {
    expect(target.tagName).toBe('SECTION')
  }
  /** Match the browser observer cleanup contract. */
  disconnect(): void {}
}

/** Flush lazy module resolution and React effects without advancing real animation frames. */
async function flush(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

/** Start an eligible Live preview using the same lazy controller path as the component. */
async function mountPreview(): Promise<HTMLElement> {
  await act(async () => root.render(createElement(SantaFlight, { previewTime: null })))
  intersection?.(true)
  mocked.idle?.()
  await flush()
  const host = document.querySelector<HTMLElement>('[data-testid="santa-flight"]')
  if (!host) throw new Error('Missing Santa preview host')
  return host
}

/** Exercise visibility and intersection gates without changing preview selection. */
function setPreviewInactive(reason: 'hidden' | 'offscreen', inactive: boolean): void {
  if (reason === 'hidden') {
    hidden = inactive
    document.dispatchEvent(new Event('visibilitychange'))
  } else intersection?.(!inactive)
}

beforeEach(async () => {
  mocked.status = 'allowed'
  mocked.listeners.clear()
  frames = new Map()
  vi.stubGlobal('Worker', class {})
  Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', {
    configurable: true,
    value: vi.fn(),
  })
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    const id = ++nextFrame
    frames.set(id, callback)
    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames.delete(id)
  })
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('IntersectionObserver', Observer)
  vi.stubGlobal('matchMedia', () => motion)
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
  hidden = false
  motion.matches = false
  section = document.createElement('section')
  document.body.append(section)
  root = createRoot(section)
  await act(async () => {
    root.render(createElement(SantaFlight))
  })
})

afterEach(async () => {
  await act(async () => {
    root.unmount()
  })
  section.remove()
  delete (HTMLCanvasElement.prototype as Partial<HTMLCanvasElement>).transferControlToOffscreen
  vi.unstubAllGlobals()
})

describe('Santa lifecycle eligibility', () => {
  it('never imports early and cannot create a renderer from a pending import after unmount', async () => {
    intersection?.(true)
    expect(mocked.imported).not.toHaveBeenCalled()
    motion.matches = true
    mocked.idle?.()
    await flush()
    expect(mocked.imported).not.toHaveBeenCalled()
    motion.matches = false
    hidden = true
    motion.dispatchEvent(new Event('change'))
    await flush()
    expect(mocked.imported).not.toHaveBeenCalled()
    hidden = false
    intersection?.(false)
    document.dispatchEvent(new Event('visibilitychange'))
    await flush()
    expect(mocked.imported).not.toHaveBeenCalled()
    intersection?.(true)
    act(() => {
      root.unmount()
    })
    root = createRoot(section)
    await flush()
    expect(mocked.imported).toHaveBeenCalledOnce()
    expect(mocked.create).not.toHaveBeenCalled()
    expect(document.querySelector('[data-testid="santa-flight"]')).toBeNull()
  })

  it.each(['unmount', 'motion', 'offscreen'] as const)(
    'stops the controller immediately when eligibility is lost during its preparation: %s',
    async (loss) => {
      intersection?.(true)
      mocked.idle?.()
      await flush()
      expect(mocked.create).toHaveBeenCalledOnce()
      if (loss === 'unmount') {
        act(() => root.unmount())
        root = createRoot(section)
        expect(mocked.dispose).toHaveBeenCalledOnce()
      } else if (loss === 'motion') {
        motion.matches = true
        motion.dispatchEvent(new Event('change'))
        expect(mocked.dispose).toHaveBeenCalledOnce()
      } else {
        intersection?.(false)
        expect(mocked.run).toHaveBeenLastCalledWith(false)
        intersection?.(true)
        expect(mocked.create).toHaveBeenCalledOnce()
        expect(mocked.run).toHaveBeenLastCalledWith(true)
      }
    },
  )

  it('pauses and hides offscreen, seeks in place and disposes when motion is reduced', async () => {
    intersection?.(true)
    mocked.idle?.()
    await flush()
    expect(mocked.create).toHaveBeenCalledOnce()
    const host = document.querySelector<HTMLElement>('[data-testid="santa-flight"]')
    expect(host?.parentElement).toBe(document.body)
    expect(host?.style.visibility).toBe('visible')
    intersection?.(false)
    expect(mocked.run).toHaveBeenLastCalledWith(false)
    expect(host?.style.visibility).toBe('hidden')
    intersection?.(true)
    expect(mocked.run).toHaveBeenLastCalledWith(true)
    hidden = true
    document.dispatchEvent(new Event('visibilitychange'))
    expect(mocked.run).toHaveBeenLastCalledWith(false)
    hidden = false
    document.dispatchEvent(new Event('visibilitychange'))
    motion.matches = true
    motion.dispatchEvent(new Event('change'))
    expect(mocked.dispose).toHaveBeenCalledOnce()
    expect(host?.style.visibility).toBe('hidden')
  })

  it('keeps the host usable when controller creation fails', async () => {
    mocked.create.mockImplementationOnce(() => {
      throw new Error('Controller unavailable')
    })
    intersection?.(true)
    mocked.idle?.()
    await flush()
    expect(document.querySelector('[data-testid="santa-flight"] canvas')).toBeNull()
    expect(
      document.querySelector<HTMLElement>('[data-testid="santa-flight"]')?.dataset.status,
    ).toBe('unavailable')
  })

  it('requires current healthy admission before controller creation and preserves an existing renderer when pending', async () => {
    mocked.status = 'pending'
    intersection?.(true)
    mocked.idle?.()
    await flush()
    expect(mocked.create).not.toHaveBeenCalled()
    expect(frames.size).toBe(1)
    mocked.status = 'allowed'
    for (const listener of mocked.listeners) listener()
    await flush()
    expect(mocked.create).toHaveBeenCalledOnce()
    expect(mocked.create).toHaveBeenLastCalledWith(expect.any(HTMLDivElement), null, mocked.block)
    mocked.status = 'pending'
    for (const listener of mocked.listeners) listener()
    expect(mocked.dispose).not.toHaveBeenCalled()
    expect(mocked.retire).not.toHaveBeenCalled()
    expect(mocked.run).toHaveBeenLastCalledWith(true)
  })

  it('retires a visible pass after a block without hiding its host and stops the main sampler', async () => {
    intersection?.(true)
    mocked.idle?.()
    await flush()
    const host = document.querySelector<HTMLElement>('[data-testid="santa-flight"]')
    mocked.block()
    expect(mocked.retire).toHaveBeenCalledOnce()
    expect(mocked.dispose).not.toHaveBeenCalled()
    expect(host?.style.visibility).toBe('visible')
    expect(mocked.run).toHaveBeenLastCalledWith(true)
    expect(frames.size).toBe(0)
    intersection?.(false)
    expect(mocked.run).toHaveBeenLastCalledWith(false)
    expect(host?.style.visibility).toBe('hidden')
  })

  it('keeps one sampler chain through synchronous notifications and resets inactive or resized evidence', async () => {
    mocked.status = 'pending'
    intersection?.(true)
    mocked.idle?.()
    expect(frames.size).toBe(1)
    mocked.record.mockImplementationOnce(() => {
      mocked.status = 'allowed'
      for (const listener of mocked.listeners) listener()
    })
    const pending = [...frames.values()]
    frames.clear()
    for (const callback of pending) callback(1_000)
    await flush()
    expect(mocked.record).toHaveBeenLastCalledWith(1_000)
    expect(frames.size).toBe(1)
    const resets = mocked.reset.mock.calls.length
    window.dispatchEvent(new Event('resize'))
    expect(mocked.reset).toHaveBeenCalledTimes(resets + 1)
    intersection?.(false)
    expect(frames.size).toBe(0)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames.size).toBe(0)
    expect(mocked.block).not.toHaveBeenCalled()
  })

  it('rejects missing worker capabilities before importing a controller and keeps previews isolated', async () => {
    vi.stubGlobal('Worker', undefined)
    intersection?.(true)
    mocked.idle?.()
    await flush()
    expect(mocked.create).not.toHaveBeenCalled()
    expect(mocked.block).toHaveBeenCalledOnce()
    const blocks = mocked.block.mock.calls.length
    await act(async () => root.render(createElement(SantaFlight, { previewTime: -1 })))
    intersection?.(true)
    mocked.idle?.()
    await flush()
    expect(mocked.create).not.toHaveBeenCalled()
    expect(mocked.block).toHaveBeenCalledTimes(blocks)
    expect(
      document.querySelector<HTMLElement>('[data-testid="santa-flight"]')?.dataset.status,
    ).toBe('unavailable')
  })

  it('bypasses a blocked production gate for a worker preview without sampling or changing the block', async () => {
    mocked.status = 'blocked'
    await act(async () => root.render(createElement(SantaFlight, { previewTime: -1 })))
    const resets = mocked.reset.mock.calls.length
    intersection?.(true)
    mocked.idle?.()
    await flush()
    expect(mocked.create).toHaveBeenLastCalledWith(expect.any(HTMLDivElement), -1, undefined)
    expect(frames.size).toBe(0)
    expect(mocked.status).toBe('blocked')
    expect(mocked.reset).toHaveBeenCalledTimes(resets)
    expect(mocked.block).not.toHaveBeenCalled()
  })

  it('seeks preview changes without remounting the renderer', async () => {
    await act(async () => {
      root.render(createElement(SantaFlight, { previewTime: -1 }))
    })
    intersection?.(true)
    mocked.idle?.()
    await flush()
    expect(mocked.create).toHaveBeenCalledOnce()
    expect(mocked.create).toHaveBeenLastCalledWith(expect.any(HTMLDivElement), -1, undefined)
    const host = document.querySelector<HTMLElement>('[data-testid="santa-flight"]')
    expect(section.contains(host)).toBe(true)
    expect(host?.parentElement).not.toBe(document.body)
    await act(async () => {
      root.render(createElement(SantaFlight, { previewTime: 18 }))
    })
    expect(mocked.seek).toHaveBeenLastCalledWith(18)
    expect(host?.parentElement).toBe(document.body)
    expect(document.querySelector('[data-testid="santa-flight"]')).toBe(host)
    expect(mocked.create).toHaveBeenCalledOnce()
    await act(async () => {
      root.render(createElement(SantaFlight, { previewTime: -1 }))
    })
    expect(section.contains(host)).toBe(true)
    expect(mocked.seek).toHaveBeenLastCalledWith(-1)
    expect(mocked.create).toHaveBeenCalledOnce()
    await act(async () => {
      root.render(createElement(SantaFlight, { previewTime: null }))
    })
    expect(mocked.seek).toHaveBeenLastCalledWith(null)
    expect(mocked.create).toHaveBeenCalledOnce()
    expect(mocked.dispose).not.toHaveBeenCalled()
  })

  it.each([-1, 6, 18])(
    'recovers an already retiring preview only when static pose %s is selected',
    async (time) => {
      mocked.status = 'blocked'
      const host = await mountPreview()
      const resets = mocked.reset.mock.calls.length
      host.dataset.status = 'retiring'
      const disposals = mocked.dispose.mock.calls.length
      document.dispatchEvent(new Event('visibilitychange'))
      window.dispatchEvent(new Event('resize'))
      await act(async () => root.render(createElement(SantaFlight, { previewTime: null })))
      expect(mocked.create).toHaveBeenCalledOnce()
      expect(mocked.dispose).toHaveBeenCalledTimes(disposals)
      await act(async () => root.render(createElement(SantaFlight, { previewTime: time })))
      expect(mocked.dispose).toHaveBeenCalledTimes(disposals + 1)
      expect(mocked.create).toHaveBeenCalledTimes(2)
      expect(mocked.create).toHaveBeenLastCalledWith(host, time, undefined)
      expect(document.querySelector('[data-testid="santa-flight"]')).toBe(host)
      expect(frames.size).toBe(0)
      expect(mocked.status).toBe('blocked')
      expect(mocked.reset).toHaveBeenCalledTimes(resets)
      expect(mocked.block).not.toHaveBeenCalled()
      expect(mocked.record).not.toHaveBeenCalled()
      await flush()
      expect(mocked.create).toHaveBeenCalledTimes(2)
      expect(mocked.dispose).toHaveBeenCalledTimes(disposals + 1)
    },
  )

  it.each(['retiring', 'retired'] as const)(
    'recovers a static selection when the worker publishes %s after its seek was ignored',
    async (status) => {
      mocked.status = 'blocked'
      const host = await mountPreview()
      const resets = mocked.reset.mock.calls.length
      host.dataset.status = 'ready'
      await act(async () => root.render(createElement(SantaFlight, { previewTime: 18 })))
      expect(mocked.seek).toHaveBeenLastCalledWith(18)
      expect(mocked.create).toHaveBeenCalledOnce()
      const disposals = mocked.dispose.mock.calls.length
      host.dataset.status = status
      await flush()
      expect(mocked.create).toHaveBeenCalledTimes(2)
      expect(mocked.create).toHaveBeenLastCalledWith(host, 18, undefined)
      expect(mocked.dispose).toHaveBeenCalledTimes(disposals + 1)
      expect(host.dataset.status).toBe('loading')
      await flush()
      expect(mocked.create).toHaveBeenCalledTimes(2)
      expect(mocked.dispose).toHaveBeenCalledTimes(disposals + 1)
      expect(mocked.status).toBe('blocked')
      expect(mocked.reset).toHaveBeenCalledTimes(resets)
      expect(mocked.block).not.toHaveBeenCalled()
      expect(mocked.record).not.toHaveBeenCalled()
      expect(frames.size).toBe(0)
    },
  )

  it.each(['hidden', 'offscreen'] as const)(
    'defers late retirement recovery while %s and keeps the latest static pose',
    async (inactive) => {
      const host = await mountPreview()
      host.dataset.status = 'ready'
      await act(async () => root.render(createElement(SantaFlight, { previewTime: 6 })))
      setPreviewInactive(inactive, true)
      const disposals = mocked.dispose.mock.calls.length
      host.dataset.status = 'retiring'
      await flush()
      expect(mocked.dispose).toHaveBeenCalledTimes(disposals)
      expect(mocked.create).toHaveBeenCalledOnce()
      host.dataset.status = 'retired'
      await flush()
      await act(async () => root.render(createElement(SantaFlight, { previewTime: 18 })))
      expect(mocked.dispose).toHaveBeenCalledTimes(disposals)
      expect(mocked.create).toHaveBeenCalledOnce()
      setPreviewInactive(inactive, false)
      expect(mocked.create).toHaveBeenCalledTimes(2)
      expect(mocked.create).toHaveBeenLastCalledWith(host, 18, undefined)
      expect(mocked.dispose).toHaveBeenCalledTimes(disposals + 1)
      await flush()
      expect(mocked.create).toHaveBeenCalledTimes(2)
    },
  )

  it('does not recover static previews after a genuine worker failure', async () => {
    const host = await mountPreview()
    await act(async () => root.render(createElement(SantaFlight, { previewTime: 6 })))
    host.dataset.status = 'unavailable'
    await flush()
    await act(async () => root.render(createElement(SantaFlight, { previewTime: 18 })))
    expect(host.dataset.status).toBe('unavailable')
    expect(mocked.create).toHaveBeenCalledOnce()
    expect(mocked.dispose).not.toHaveBeenCalled()
  })

  it.each(['hidden', 'offscreen'] as const)(
    'cancels deferred static recovery when Live is reselected while %s',
    async (inactive) => {
      const host = await mountPreview()
      setPreviewInactive(inactive, true)
      host.dataset.status = 'retiring'
      await act(async () => root.render(createElement(SantaFlight, { previewTime: 6 })))
      await flush()
      expect(mocked.dispose).not.toHaveBeenCalled()
      expect(mocked.create).toHaveBeenCalledOnce()
      await act(async () => root.render(createElement(SantaFlight, { previewTime: null })))
      setPreviewInactive(inactive, false)
      host.dataset.status = 'retired'
      await flush()
      expect(mocked.dispose).not.toHaveBeenCalled()
      expect(mocked.create).toHaveBeenCalledOnce()
      expect(host.dataset.status).toBe('retired')
    },
  )
})

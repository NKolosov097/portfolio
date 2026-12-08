import { act, createElement } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SparkleField, WORKER_HANDSHAKE_TIMEOUT_MS } from './SparkleField'

import { ESparkleFieldPreset } from '@/home-sections/Home/types/home.type'

const gate = vi.hoisted(() => ({ block: vi.fn(), resetSamples: vi.fn(), reportSnow: vi.fn() }))
vi.mock('@/home-sections/Home/helpers/winterPerformance', () => ({ winterPerformance: gate }))
vi.mock('@/home-sections/Home/helpers/sparkleSprites', () => ({
  buildSparkleAtlas: () => ({ frames: [['flake']], bucketSizes: [8], paddingFactor: 1 }),
  resolveSpriteBucketIndex: () => 0,
}))

const workers: TestWorker[] = []
const resizeCallbacks = new Map<Element, ResizeObserverCallback>()
const intersections = new Map<Element, IntersectionObserverCallback>()
const context = { globalAlpha: 1, setTransform: vi.fn(), clearRect: vi.fn(), drawImage: vi.fn() }
const motion = Object.assign(new EventTarget(), { matches: false })
let root: Root
let section: HTMLElement
let hidden = false
let postFailure: string | null = null
let constructorFails = false

/** Delivers worker lifecycle events without running a second JavaScript environment. */
class TestWorker extends EventTarget {
  readonly messages: unknown[] = []
  terminate = vi.fn()
  /** Retains each transport so failures can be delivered after a component transition. */
  constructor() {
    super()
    if (constructorFails) throw new Error('Expected constructor failure')
    workers.push(this)
  }
  /** Throws at an explicit transport boundary while recording successful messages. */
  postMessage(message: { type: string }): void {
    if (message.type === postFailure) throw new Error('Expected posting failure')
    this.messages.push(message)
  }
  /** Sends an untrusted message through the host's actual transport validator. */
  emit(data: unknown): void {
    this.dispatchEvent(new MessageEvent('message', { data }))
  }
}

/** Records resize targets for deterministic first paints. */
class TestResizeObserver {
  constructor(private readonly callback: ResizeObserverCallback) {}
  /** Keeps observers separate because snow bounds and the transport observe different nodes. */
  observe(target: Element): void {
    resizeCallbacks.set(target, this.callback)
  }
  /** Releases captured targets on normal cleanup. */
  disconnect(): void {
    for (const [target, callback] of resizeCallbacks)
      if (callback === this.callback) resizeCallbacks.delete(target)
  }
}

/** Records field intersection without depending on jsdom layout. */
class TestIntersectionObserver {
  constructor(private readonly callback: IntersectionObserverCallback) {}
  /** Captures the field's active intersection subscription. */
  observe(target: Element): void {
    intersections.set(target, this.callback)
  }
  /** Releases subscriptions owned by the departing transport. */
  disconnect(): void {
    for (const [target, callback] of intersections)
      if (callback === this.callback) intersections.delete(target)
  }
}

/** Obtains the current layer without accidentally selecting a retiring layer. */
const field = (): HTMLElement => {
  const current = section.querySelector<HTMLElement>('[data-preset]:not([data-leaving])')
  if (!current) throw new Error('Expected the active field')
  return current
}

/** Delivers the observer events needed for an actual visible first paint. */
const reveal = (): void => {
  const target = field()
  resizeCallbacks.get(target)?.(
    [{ contentRect: new DOMRect(0, 0, 600, 400) } as ResizeObserverEntry],
    {} as ResizeObserver,
  )
  intersections.get(target)?.(
    [{ isIntersecting: true } as IntersectionObserverEntry],
    {} as IntersectionObserver,
  )
}

/** Mounts the real host and flushes its canvas/observer effects. */
const mount = async (preset = ESparkleFieldPreset.snow): Promise<void> => {
  await act(async () => root.render(createElement(SparkleField, { preset })))
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('Worker', TestWorker)
  vi.stubGlobal('ResizeObserver', TestResizeObserver)
  vi.stubGlobal('IntersectionObserver', TestIntersectionObserver)
  vi.stubGlobal('matchMedia', (query: string) =>
    query.includes('reduced-motion')
      ? motion
      : Object.assign(new EventTarget(), { matches: false }),
  )
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 600, 400),
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  )
  Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', {
    configurable: true,
    value: vi.fn(() => ({})),
  })
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => {
    throw new Error('Unexpected main animation loop')
  })
  workers.length = 0
  resizeCallbacks.clear()
  intersections.clear()
  hidden = false
  motion.matches = false
  postFailure = null
  constructorFails = false
  section = document.createElement('section')
  document.body.append(section)
  root = createRoot(section)
})

afterEach(async () => {
  await act(async () => root.unmount())
  section.remove()
  Reflect.deleteProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen')
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('snow host resource policy', () => {
  // A departing engine cannot resume; retain its field but replace its renderer on rapid reversal.
  it.each([ESparkleFieldPreset.snow, ESparkleFieldPreset.sparkles])(
    'restarts a retained %s renderer when the appearance reverses during crossfade',
    async (preset) => {
      await mount(preset)
      reveal()
      const originalField = field()
      const originalCanvas = originalField.querySelector('canvas')
      const originalWorker = workers[0]
      originalWorker.emit({ type: 'ready' })
      originalWorker.emit({ type: 'initialized' })

      await mount(
        preset === ESparkleFieldPreset.snow
          ? ESparkleFieldPreset.sparkles
          : ESparkleFieldPreset.snow,
      )
      reveal()
      const outgoingWorker = workers[1]
      outgoingWorker.emit({ type: 'ready' })
      outgoingWorker.emit({ type: 'initialized' })
      expect(originalWorker.messages).toContainEqual({ type: 'exit' })
      expect(originalWorker.terminate).not.toHaveBeenCalled()
      expect(originalCanvas?.isConnected).toBe(true)
      expect(section.querySelectorAll('canvas')).toHaveLength(2)

      await mount(preset)
      reveal()
      expect(field()).toBe(originalField)
      expect(originalCanvas?.isConnected).toBe(false)
      expect(field().querySelector('canvas')).not.toBe(originalCanvas)
      expect(originalWorker.messages).toContainEqual({ type: 'destroy' })
      expect(originalWorker.terminate).toHaveBeenCalledOnce()
      expect(outgoingWorker.messages).toContainEqual({ type: 'exit' })
      expect(outgoingWorker.terminate).not.toHaveBeenCalled()
      expect(workers).toHaveLength(3)
      expect(section.querySelectorAll('canvas')).toHaveLength(2)

      const currentWorker = workers[2]
      currentWorker.emit({ type: 'ready' })
      currentWorker.emit({ type: 'initialized' })
      expect(currentWorker.messages).not.toContainEqual({ type: 'exit' })
      expect(field().dataset).toMatchObject({ backend: 'worker', ready: 'true', running: 'true' })

      await act(async () => vi.advanceTimersByTime(4_400))
      expect(outgoingWorker.terminate).toHaveBeenCalledOnce()
      expect(currentWorker.terminate).not.toHaveBeenCalled()
      expect(field()).toBe(originalField)
      expect(field().dataset.running).toBe('true')
      expect(section.querySelectorAll('canvas')).toHaveLength(1)
    },
  )

  it.each([
    'unsupported',
    'constructor',
    'transfer',
    'init-post',
    'run-post',
    'messageerror',
    'late-error',
    'startup-timeout',
  ] as const)(
    'paints visible static flakes with no main animation loop after %s',
    async (failure) => {
      if (failure === 'unsupported') vi.stubGlobal('Worker', undefined)
      if (failure === 'constructor') constructorFails = true
      if (failure === 'transfer')
        Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', {
          configurable: true,
          value: vi.fn(() => {
            throw new Error('Expected transfer failure')
          }),
        })
      if (failure === 'init-post') postFailure = 'init'
      await mount()
      await act(async () => {
        reveal()
        workers[0]?.emit({ type: 'ready' })
        if (failure === 'run-post') postFailure = 'run'
        if (failure === 'run-post' || failure === 'late-error')
          workers[0]?.emit({ type: 'initialized' })
        if (failure === 'messageerror' || failure === 'late-error')
          workers[0]?.dispatchEvent(
            new Event(failure === 'messageerror' ? 'messageerror' : 'error', { cancelable: true }),
          )
        if (failure === 'startup-timeout') vi.advanceTimersByTime(WORKER_HANDSHAKE_TIMEOUT_MS)
      })
      await act(async () => reveal())
      expect(field().dataset).toMatchObject({
        backend: 'main',
        tier: 'static',
        motion: 'static',
        running: 'false',
        ready: 'true',
      })
      expect(context.drawImage).toHaveBeenCalled()
      expect(context.globalAlpha).toBe(1)
      expect(window.requestAnimationFrame).not.toHaveBeenCalled()
      expect(gate.block).toHaveBeenCalled()
      if (workers[0]) expect(workers[0].terminate).toHaveBeenCalledOnce()
    },
  )

  it('waits for initialization and never resumes an offscreen field on visibility change', async () => {
    await mount()
    reveal()
    workers[0].emit({ type: 'ready' })
    expect(field().dataset.ready).toBe('false')
    resizeCallbacks.get(field())?.(
      [{ contentRect: new DOMRect(0, 0, 900, 500) } as ResizeObserverEntry],
      {} as ResizeObserver,
    )
    workers[0].emit({ type: 'initialized' })
    expect(workers[0].messages).toContainEqual({
      type: 'viewport',
      width: 900,
      height: 500,
      devicePixelRatio: window.devicePixelRatio,
      generation: expect.any(Number),
    })
    expect(field().dataset).toMatchObject({ backend: 'worker', ready: 'true', running: 'true' })
    intersections.get(field())?.(
      [{ isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    hidden = true
    document.dispatchEvent(new Event('visibilitychange'))
    hidden = false
    document.dispatchEvent(new Event('visibilitychange'))
    expect(workers[0].messages.at(-1)).toEqual({
      type: 'run',
      isRunning: false,
      generation: expect.any(Number),
    })
    expect(field().dataset.running).toBe('false')
  })

  it('ignores invalid, inactive and retired-layer performance messages', async () => {
    await mount()
    reveal()
    const worker = workers[0]
    worker.emit({ type: 'ready' })
    worker.emit({ type: 'initialized' })
    const sample = { tier: 'high', frameMs: 16, workMs: 0 }
    worker.emit({ type: 'performance', sample: { ...sample, workMs: Number.NaN }, generation: 1 })
    expect(gate.reportSnow).not.toHaveBeenCalled()
    worker.emit({ type: 'performance', sample, generation: 1 })
    expect(gate.reportSnow).toHaveBeenCalledExactlyOnceWith(sample)
    await mount(ESparkleFieldPreset.sparkles)
    worker.emit({ type: 'performance', sample, generation: 1 })
    worker.emit({ type: 'tier', tier: 'low', generation: 1 })
    expect(gate.reportSnow).toHaveBeenCalledOnce()
    expect(gate.block).not.toHaveBeenCalled()
    await act(async () => vi.advanceTimersByTime(4_400))
    worker.emit({ type: 'performance', sample, generation: 1 })
    expect(gate.reportSnow).toHaveBeenCalledOnce()
  })

  it('does not turn reduced-motion preference into a permanent performance denial', async () => {
    motion.matches = true
    await mount()
    reveal()
    expect(field().dataset.motion).toBe('static')
    expect(gate.block).not.toHaveBeenCalled()
    await act(async () => {
      motion.matches = false
      motion.dispatchEvent(new Event('change'))
    })
    reveal()
    workers[0].emit({ type: 'ready' })
    workers[0].emit({ type: 'initialized' })
    expect(field().dataset.motion).toBe('animated')
    expect(gate.block).not.toHaveBeenCalled()
    expect(gate.resetSamples).toHaveBeenCalled()
  })

  it('rejects queued pre-resize and pre-pause reports while accepting current quality', async () => {
    await mount()
    reveal()
    const worker = workers[0]
    worker.emit({ type: 'ready' })
    worker.emit({ type: 'initialized' })
    resizeCallbacks.get(field())?.(
      [{ contentRect: new DOMRect(0, 0, 900, 500) } as ResizeObserverEntry],
      {} as ResizeObserver,
    )
    worker.emit({
      type: 'performance',
      sample: { tier: 'high', frameMs: 16, workMs: 0 },
      generation: 1,
    })
    worker.emit({ type: 'tier', tier: 'low', generation: 1 })
    expect(gate.reportSnow).not.toHaveBeenCalled()
    expect(gate.block).not.toHaveBeenCalled()
    intersections.get(field())?.(
      [{ isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    intersections.get(field())?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    worker.emit({
      type: 'performance',
      sample: { tier: 'high', frameMs: 16, workMs: 0 },
      generation: 2,
    })
    worker.emit({ type: 'tier', tier: 'static', generation: 2 })
    expect(gate.reportSnow).not.toHaveBeenCalled()
    expect(gate.block).not.toHaveBeenCalled()
    worker.emit({ type: 'tier', tier: 'low', generation: 4 })
    expect(gate.block).toHaveBeenCalledOnce()
    expect(field().dataset.tier).toBe('low')
  })
})

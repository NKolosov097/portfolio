import {
  isSantaOutbound,
  validSantaTime,
  type SantaInbound,
  type SantaRenderer,
  type SantaState,
} from './santaWorkerProtocol'

export type { SantaRenderer } from './santaWorkerProtocol'

/** Own one worker canvas and release unavailable backends without main-thread rendering. */
export function createSantaController(
  container: HTMLDivElement,
  initialTime: number | null,
  onPerformanceBlock?: VoidFunction,
): SantaRenderer {
  let disposed = false
  let unavailable = false
  let retiring = false
  let retired = false
  let notified = false
  let running = false
  let previewTime = validSantaTime(initialTime) ? initialTime : null
  let width = Math.max(1, container.clientWidth)
  let height = Math.max(1, container.clientHeight)
  let devicePixelRatio = window.devicePixelRatio || 1
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  canvas.style.display = 'block'
  container.append(canvas)
  let worker: Worker | null = null
  let initialized = false
  let ready = false
  let helloTimer: number | null = null
  let startupTimer: number | null = null
  let startupStarted: number | null = null
  let remainingStartup = 20_000
  let teardownTimer: number | null = null

  /** Notify production once; previews deliberately supply no shared performance callback. */
  function block(): void {
    if (notified) return
    notified = true
    onPerformanceBlock?.()
  }

  /** Write only changed lifecycle metadata, never frame-by-frame DOM state. */
  function state(value: SantaState): void {
    if (disposed) return
    for (const [key, next] of Object.entries(value)) {
      if (next !== undefined && container.dataset[key] !== String(next))
        container.dataset[key] = String(next)
    }
  }

  /** Cancel startup deadlines while preserving the active-time budget. */
  function pauseDeadline(): void {
    if (startupTimer !== null) window.clearTimeout(startupTimer)
    if (startupStarted !== null)
      remainingStartup = Math.max(0, remainingStartup - (performance.now() - startupStarted))
    startupTimer = null
    startupStarted = null
  }

  /** Apply the readiness deadline only while the host actually asks for presentation. */
  function deadline(): void {
    pauseDeadline()
    if (!disposed && !unavailable && !retiring && initialized && !ready && running) {
      startupStarted = performance.now()
      startupTimer = window.setTimeout(fail, remainingStartup)
    }
  }

  /** Detach all listeners before terminating so queued failures cannot revive the backend. */
  function terminate(): void {
    if (teardownTimer !== null) window.clearTimeout(teardownTimer)
    teardownTimer = null
    if (!worker) return
    worker.removeEventListener('message', message)
    worker.removeEventListener('error', workerError)
    worker.removeEventListener('messageerror', workerError)
    worker.terminate()
    worker = null
  }

  /** Release all nonvisual host resources after any terminal worker outcome. */
  function release(): void {
    if (helloTimer !== null) window.clearTimeout(helloTimer)
    helloTimer = null
    pauseDeadline()
    observer.disconnect()
    terminate()
  }

  /** Never recover worker failure by importing models or drawing on the main thread. */
  function fail(): void {
    if (disposed || unavailable || retired) return
    unavailable = true
    running = false
    release()
    canvas.remove()
    container.dataset.backend = 'unavailable'
    state({ status: 'unavailable', running: false })
    block()
  }

  /** Convert transport exceptions to the same terminal failure policy. */
  function post(value: SantaInbound, transfer: Transferable[] = []): void {
    try {
      worker?.postMessage(value, transfer)
    } catch {
      fail()
    }
  }

  /** Mark worker transport failures handled without blocking the rest of the page. */
  function workerError(event: Event): void {
    event.preventDefault()
    fail()
  }

  /** Accept only valid lifecycle replies from the currently owned worker. */
  function message(event: MessageEvent<unknown>): void {
    if (disposed) {
      if (isSantaOutbound(event.data) && event.data.type === 'disposed') terminate()
      return
    }
    if (unavailable || retired) return
    if (!isSantaOutbound(event.data)) return fail()
    const value = event.data
    if (value.type === 'hello') {
      if (initialized || retiring) return fail()
      if (helloTimer !== null) window.clearTimeout(helloTimer)
      helloTimer = null
      try {
        const offscreen = canvas.transferControlToOffscreen()
        initialized = true
        post(
          {
            type: 'init',
            canvas: offscreen,
            width,
            height,
            devicePixelRatio,
            previewTime,
            isRunning: running,
          },
          [offscreen],
        )
        deadline()
      } catch {
        fail()
      }
    } else if (value.type === 'ready') {
      if (!initialized) return fail()
      if (retiring) return
      ready = true
      pauseDeadline()
      state({ status: 'ready', running })
    } else if (value.type === 'state') {
      if (!initialized) return fail()
      if (value.state.status === 'unavailable') return fail()
      if (value.state.status === 'retiring' || value.state.status === 'retired') {
        retiring = true
        pauseDeadline()
        if (value.state.status === 'retired') {
          retired = true
          running = false
          release()
        }
        state({ ...value.state, running })
        block()
      } else if (!retiring || value.state.status === undefined) state({ ...value.state, running })
    } else fail()
  }

  /** Follow CSS viewport changes without reallocating the healthy transferred canvas. */
  function resize(): void {
    if (disposed || unavailable || retired) return
    const nextWidth = Math.max(1, container.clientWidth)
    const nextHeight = Math.max(1, container.clientHeight)
    const nextRatio = window.devicePixelRatio || 1
    if (width === nextWidth && height === nextHeight && devicePixelRatio === nextRatio) return
    width = nextWidth
    height = nextHeight
    devicePixelRatio = nextRatio
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    if (initialized) post({ type: 'resize', width, height, devicePixelRatio })
  }

  const observer = new ResizeObserver(resize)
  observer.observe(container)
  state({ running: false })
  container.dataset.status = 'loading'
  if (typeof Worker !== 'undefined' && typeof canvas.transferControlToOffscreen === 'function') {
    try {
      worker = new Worker(new URL('./santa.worker.ts', import.meta.url), { type: 'module' })
      container.dataset.backend = 'worker'
      worker.addEventListener('message', message)
      worker.addEventListener('error', workerError)
      worker.addEventListener('messageerror', workerError)
      helloTimer = window.setTimeout(fail, 3_000)
    } catch {
      fail()
    }
  } else fail()

  return {
    /** Preserve visibility controls while a visible retiring pass finishes its original route. */
    setRunning(value) {
      if (disposed || unavailable || retired || running === value) return
      running = value
      state({ running: value })
      if (initialized) post({ type: 'run', value })
      deadline()
    },
    /** Retain the newest preview pose until retirement makes the timeline terminal. */
    seek(seconds) {
      if (disposed || unavailable || retiring) return
      previewTime = validSantaTime(seconds) ? seconds : null
      if (initialized) post({ type: 'seek', seconds: previewTime })
    },
    /** Retire once, cancelling unseen startup immediately rather than awaiting model preparation. */
    retire() {
      if (disposed || unavailable || retiring) return
      retiring = true
      pauseDeadline()
      if (initialized) post({ type: 'retire' })
      else {
        retired = true
        running = false
        release()
      }
      if (!unavailable) state({ status: retired ? 'retired' : 'retiring', running })
      block()
    },
    /** Bound cooperative worker shutdown while removing the host canvas immediately. */
    dispose() {
      if (disposed) return
      disposed = true
      observer.disconnect()
      if (helloTimer !== null) window.clearTimeout(helloTimer)
      pauseDeadline()
      if (worker) {
        try {
          worker.postMessage({ type: 'dispose' } satisfies SantaInbound)
          teardownTimer = window.setTimeout(terminate, 1_000)
        } catch {
          terminate()
        }
      }
      canvas.remove()
    },
  }
}

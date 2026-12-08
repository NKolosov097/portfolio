'use client'

import styles from './SparkleField.module.css'

import { useCallback, useEffect, useRef, useState } from 'react'

import { SPARKLE_FIELD_PRESETS } from '@/constants/home.constants'
import { prefersReducedMotion } from '@/helpers/prefersReducedMotion'
import {
  createSparkleController,
  ISparkleController,
} from '@/home-sections/Home/helpers/sparkleController'
import { resolveInitialSparkleTier } from '@/home-sections/Home/helpers/sparkleGovernor'
import { buildSparkleAtlas } from '@/home-sections/Home/helpers/sparkleSprites'
import { winterPerformance } from '@/home-sections/Home/helpers/winterPerformance'
import {
  canUseSparkleWorker,
  isSparkleWorkerMessage,
} from '@/home-sections/Home/helpers/sparkleTransport'
import {
  ESparkleFieldPreset,
  ESparkleTier,
  ESparkleWorkerInboundType,
  ESparkleWorkerOutboundType,
  IPointerPosition,
  ISparkleRasterContext,
  ISpriteSurface,
  TSparkleWorkerInbound,
} from '@/home-sections/Home/types/home.type'

/** Media query whose match means the visitor has a precise pointer worth reacting to. */
const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)'

/** Media query used to keep the field in step with the OS reduced-motion setting. */
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** Media query whose match means the primary input is coarse, which correlates with weaker GPUs. */
const COARSE_POINTER_QUERY = '(pointer: coarse)'

/**
 * How long the worker may take to announce itself. A worker that fails while loading its own module
 * graph rejects inside its scope instead of raising `error`, so silence has to trigger the fallback.
 * A slow device can take over 1.5s to load the module and its canvas, which is not a failure.
 */
export const WORKER_HANDSHAKE_TIMEOUT_MS = 4_000

/** A deadline firing this late means a busy main thread, not a silent worker, held the reply. */
const WORKER_HANDSHAKE_STALL_MS = 250

/** Reads the optional `navigator.deviceMemory` signal without assuming the browser exposes it. */
const readDeviceMemory = (): number | undefined => {
  const candidate = Reflect.get(navigator, 'deviceMemory')

  return typeof candidate === 'number' ? candidate : undefined
}

/** Constructs the field worker, or returns `null` so the same pass falls through to the main thread. */
const createSparkleWorker = (): Worker | null => {
  try {
    return new Worker(new URL('../../workers/sparkleField.worker.ts', import.meta.url))
  } catch {
    return null
  }
}

/** Allocates a detached canvas to bake one sprite frame into, on the main thread. */
const createDomSpriteSurface = (size: number): ISpriteSurface | null => {
  const canvas = document.createElement('canvas')

  canvas.width = size
  canvas.height = size

  const context: ISparkleRasterContext | null = canvas.getContext('2d')

  return context ? { image: canvas, context } : null
}

interface ISparkleFieldSink {
  /** Adopts a new field size and the device's uncapped pixel ratio. */
  setViewport(width: number, height: number, devicePixelRatio: number): void
  /** Requests the loop to run or halt, and reports whether it is running afterwards. */
  setRunning(isRunning: boolean): boolean
  /** Forwards the pointer in field-local CSS pixels, or `null` once it leaves. */
  setPointerTarget(target: IPointerPosition | null): void
  /** Lets the field run out of frame instead of looping, once this preset is being replaced. */
  beginExit(): void
  /** Releases every resource the transport owns; called exactly once, on unmount. */
  dispose(): void
}

interface IObserveSparkleFieldOptions {
  /** Element whose box the field fills and whose parent the pointer is tracked over. */
  field: HTMLDivElement
  /** Transport the observers drive; the only thing that differs between the two paths. */
  sink: ISparkleFieldSink
  /** Whether pointer reactions are wanted at all, before the pointer type is even considered. */
  isPointerEnabled: boolean
  /** Returns the field's cached bounding box, or `null` once the element is gone. */
  readRect: () => DOMRect | null
  /** Invalidates the cached bounding box after anything that can have moved the field. */
  markRectStale: VoidFunction
  /** Announces that the field has a size and may be faded in. */
  onReady: VoidFunction
  /** Clears current admission evidence when a field stops or changes size. */
  resetSamples: VoidFunction
  /** Mirrors the loop's running state so the host can expose it in the DOM. */
  onRunningChange: (isRunning: boolean) => void
}

/**
 * Wires the DOM observers both transports need, leaving each transport to supply only what it does
 * with the resulting updates. Returns the teardown for everything it attached.
 */
const observeSparkleField = (options: IObserveSparkleFieldOptions): VoidFunction => {
  const { field, sink } = options
  let isIntersecting = false

  const resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0]

    if (!entry) {
      return
    }

    options.markRectStale()
    options.resetSamples()
    sink.setViewport(entry.contentRect.width, entry.contentRect.height, window.devicePixelRatio)
    options.onReady()
  })

  resizeObserver.observe(field)

  const intersectionObserver = new IntersectionObserver((entries) => {
    const entry = entries[0]

    if (!entry) {
      return
    }

    options.markRectStale()
    isIntersecting = entry.isIntersecting
    if (!isIntersecting || document.hidden) options.resetSamples()
    options.onRunningChange(sink.setRunning(isIntersecting && !document.hidden))
  })

  intersectionObserver.observe(field)

  /** Visibility cannot resume a field that is still outside the viewport. */
  const onVisibilityChange = () => {
    options.resetSamples()
    options.onRunningChange(sink.setRunning(isIntersecting && !document.hidden))
  }

  document.addEventListener('visibilitychange', onVisibilityChange)

  const onScroll = () => {
    options.markRectStale()
  }

  window.addEventListener('scroll', onScroll, { passive: true })

  const hasFinePointer = window.matchMedia(FINE_POINTER_QUERY).matches
  const section = field.parentElement

  const onPointerMove = (event: PointerEvent) => {
    const rect = options.readRect()

    if (!rect) {
      return
    }

    sink.setPointerTarget({ x: event.clientX - rect.left, y: event.clientY - rect.top })
  }

  const onPointerLeave = () => sink.setPointerTarget(null)

  const isPointerTracked = hasFinePointer && Boolean(section) && options.isPointerEnabled

  if (isPointerTracked && section) {
    section.addEventListener('pointermove', onPointerMove, { passive: true })
    section.addEventListener('pointerleave', onPointerLeave, { passive: true })
  }

  return () => {
    resizeObserver.disconnect()
    intersectionObserver.disconnect()
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('scroll', onScroll)

    if (isPointerTracked && section) {
      section.removeEventListener('pointermove', onPointerMove)
      section.removeEventListener('pointerleave', onPointerLeave)
    }

    sink.dispose()
  }
}

interface ISparkleLayerProps {
  /** Motion preset this layer is driven with; one layer never changes preset. */
  preset: ESparkleFieldPreset
  /** Restarts a retained preset's terminal renderer when it becomes current again. */
  rendererGeneration: number
  /** Whether this layer replaced another one, so its population arrives rather than simply existing. */
  isEntering: boolean
  /** Whether this layer is the outgoing one, dimming while its replacement arrives. */
  isLeaving: boolean
}

/** One field instance: its own canvas, transport and loop, mounted for as long as its preset is on screen. */
const SparkleLayer = ({
  preset,
  rendererGeneration,
  isEntering,
  isLeaving,
}: ISparkleLayerProps) => {
  const fieldRef = useRef<HTMLDivElement | null>(null)
  const sinkRef = useRef<ISparkleFieldSink | null>(null)
  const rectRef = useRef<DOMRect | null>(null)
  const isRectStaleRef = useRef(true)

  const [isReducedMotion, setIsReducedMotion] = useState(prefersReducedMotion)
  const [isWorkerEnabled, setIsWorkerEnabled] = useState(true)

  /** Caches field geometry until scrolling or resizing invalidates it. */
  const readFieldRect = useCallback((): DOMRect | null => {
    const field = fieldRef.current

    if (!field) {
      return null
    }

    if (isRectStaleRef.current || !rectRef.current) {
      rectRef.current = field.getBoundingClientRect()
      isRectStaleRef.current = false
    }

    return rectRef.current
  }, [])

  /** Invalidates field geometry without reading layout in pointer handlers. */
  const markRectStale = useCallback(() => {
    isRectStaleRef.current = true
  }, [])

  // OS changes rebuild the surface because an offscreen canvas cannot be reclaimed.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }

    const query = window.matchMedia(REDUCED_MOTION_QUERY)
    const onChange = () => setIsReducedMotion(query.matches)

    query.addEventListener('change', onChange)

    return () => query.removeEventListener('change', onChange)
  }, [])

  // Keep snow viewport-wide even when the centered section has reached its maximum width.
  useEffect(() => {
    const field = fieldRef.current
    const section = field?.parentElement

    if (preset !== ESparkleFieldPreset.snow || !field || !section) {
      return
    }

    const header = document.getElementById('page-header')

    // Measure the section instead of the field to avoid resize feedback from our own width updates.
    const syncSnowBounds = () => {
      const rect = section.getBoundingClientRect()
      const bodyBottom = document.body.getBoundingClientRect().bottom
      const fieldTop = field.getBoundingClientRect().top
      const viewportWidth = document.documentElement.clientWidth
      const headerBottom = header?.getBoundingClientRect().bottom ?? 0

      // Anchor to the document edge: a viewport offset kept any horizontal scroll alive.
      field.style.left = `${-(rect.left + window.scrollX)}px`
      field.style.width = `${viewportWidth}px`
      field.style.maxHeight = `${Math.max(0, bodyBottom - fieldTop)}px`
      field.style.setProperty('--snow-header-bottom', `${Math.max(0, headerBottom)}px`)
      field.style.setProperty(
        '--snow-fade-height',
        `${field.getBoundingClientRect().height * 0.18}px`,
      )
      markRectStale()
    }

    syncSnowBounds()

    const resizeObserver = new ResizeObserver(syncSnowBounds)

    resizeObserver.observe(section)
    resizeObserver.observe(document.body)
    if (header) resizeObserver.observe(header)
    window.addEventListener('resize', syncSnowBounds)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', syncSnowBounds)
    }
  }, [preset, markRectStale])

  // Each renderer owns a fresh surface because offscreen transfer and context creation are irreversible.
  useEffect(() => {
    const field = fieldRef.current

    if (!field) {
      return
    }

    /** Publishes lifecycle state without triggering React updates from worker messages. */
    const setIsReady = (ready: boolean): void => {
      field.dataset.ready = String(ready)
    }
    /** Publishes actual loop ownership without a per-frame React subscription. */
    const setIsRunning = (running: boolean): void => {
      field.dataset.running = String(running)
    }
    setIsReady(false)
    setIsRunning(false)

    const canvas = document.createElement('canvas')
    canvas.className = styles.canvas
    if (field.dataset.leaving !== 'true') canvas.dataset.testid = 'home-sparkle-field'
    field.append(canvas)

    const config = SPARKLE_FIELD_PRESETS[preset]

    const initialTier = isReducedMotion
      ? ESparkleTier.static
      : resolveInitialSparkleTier({
          hardwareConcurrency: navigator.hardwareConcurrency,
          deviceMemory: readDeviceMemory(),
          devicePixelRatio: window.devicePixelRatio,
          isCoarsePointer: window.matchMedia(COARSE_POINTER_QUERY).matches,
        })

    const isWorkerViable =
      isWorkerEnabled &&
      canUseSparkleWorker({
        hasWorker: typeof Worker === 'function',
        hasOffscreenCanvas: typeof canvas.transferControlToOffscreen === 'function',
        isReducedMotion,
      })

    const worker = isWorkerViable ? createSparkleWorker() : null
    const isSnow = preset === ESparkleFieldPreset.snow

    /** Only the current snow layer may update production admission evidence. */
    const isCurrentSnow = (): boolean => isSnow && field.dataset.leaving !== 'true'
    /** Resets only the active snow layer's measurements after activity changes. */
    const resetSamples: VoidFunction = () => {
      if (isCurrentSnow()) winterPerformance.resetSamples()
    }
    /** Mirrors tier changes and immediately denies Santa on the smallest snow budgets. */
    const reportTier = (nextTier: ESparkleTier): void => {
      field.dataset.tier = nextTier
      field.dataset.motion = nextTier === ESparkleTier.static ? 'static' : 'animated'
      if (
        isCurrentSnow() &&
        !isReducedMotion &&
        (nextTier === ESparkleTier.low || nextTier === ESparkleTier.static)
      )
        winterPerformance.block()
    }
    resetSamples()

    if (worker) {
      /** Whether the surface has been handed over; `transferControlToOffscreen` cannot be undone. */
      let isTransferred = false
      let isInitialized = false
      let isDisposed = false
      let isFailed = false
      let generation = 0
      let pendingViewport: { width: number; height: number; devicePixelRatio: number } | null = null
      /** Latest run request, replayed straight after the hand-off so an early one is not lost. */
      let isRunRequested = false
      /** Pending pointer flush, so at most one pointer message is posted per frame. */
      let pointerFrame: number | null = null
      /** Newest pointer position awaiting that flush. */
      let latestPointer: IPointerPosition | null = null
      /** Deadline by which the worker must have announced itself, cleared once it does. */
      let handshakeTimer: number | null = null

      /** Posting failures enter the same bounded static fallback as worker errors. */
      const postToWorker = (message: TSparkleWorkerInbound): void => {
        if (isDisposed || isFailed) return
        try {
          worker.postMessage(message)
        } catch {
          abandonWorker()
        }
      }

      /** Clears the single startup deadline on acknowledgment or disposal. */
      const clearHandshakeTimer = () => {
        if (handshakeTimer !== null) {
          window.clearTimeout(handshakeTimer)
          handshakeTimer = null
        }
      }

      /** Coalesces pointer input to one transport message per display callback. */
      const flushPointer = () => {
        pointerFrame = null
        postToWorker({ type: ESparkleWorkerInboundType.pointer, position: latestPointer })
      }

      const onWorkerMessage = (event: MessageEvent) => {
        if (isDisposed || isFailed || !isSparkleWorkerMessage(event.data)) {
          return
        }

        if (event.data.type === ESparkleWorkerOutboundType.ready && !isTransferred) {
          isTransferred = true
          try {
            const offscreen = canvas.transferControlToOffscreen()
            const rect = field.getBoundingClientRect()
            pendingViewport = null

            armHandshake()
            worker.postMessage(
              {
                type: ESparkleWorkerInboundType.init,
                canvas: offscreen,
                width: rect.width,
                height: rect.height,
                devicePixelRatio: window.devicePixelRatio,
                tier: initialTier,
                color: window.getComputedStyle(canvas).color,
                config,
                isEntering,
                isSnow,
              } satisfies TSparkleWorkerInbound,
              [offscreen],
            )
          } catch {
            abandonWorker()
          }
          return
        }
        if (
          event.data.type === ESparkleWorkerOutboundType.initialized &&
          isTransferred &&
          !isInitialized
        ) {
          isInitialized = true
          clearHandshakeTimer()
          field.dataset.backend = 'worker'
          reportTier(initialTier)
          setIsReady(true)
          if (pendingViewport)
            postToWorker({
              type: ESparkleWorkerInboundType.viewport,
              ...pendingViewport,
              generation: ++generation,
            })
          postToWorker({
            type: ESparkleWorkerInboundType.run,
            isRunning: isRunRequested,
            generation: ++generation,
          })
          setIsRunning(isRunRequested && initialTier !== ESparkleTier.static)
          if (field.dataset.leaving === 'true')
            postToWorker({ type: ESparkleWorkerInboundType.exit })
          return
        }
        if (!isInitialized) return
        if (
          (event.data.type === ESparkleWorkerOutboundType.tier ||
            event.data.type === ESparkleWorkerOutboundType.performance) &&
          event.data.generation !== generation
        )
          return
        if (event.data.type === ESparkleWorkerOutboundType.tier) {
          reportTier(event.data.tier)
          if (event.data.tier === ESparkleTier.static) setIsRunning(false)
        }
        if (
          event.data.type === ESparkleWorkerOutboundType.performance &&
          isCurrentSnow() &&
          isRunRequested &&
          !document.hidden
        )
          winterPerformance.reportSnow(event.data.sample)
      }

      /** Ends a failed worker once; React cleanup creates a fresh static canvas afterwards. */
      const abandonWorker = () => {
        if (isDisposed || isFailed) return
        isFailed = true
        clearHandshakeTimer()
        worker.removeEventListener('message', onWorkerMessage)
        worker.removeEventListener('error', onWorkerError)
        worker.removeEventListener('messageerror', onWorkerError)
        worker.terminate()
        if (pointerFrame !== null) window.cancelAnimationFrame(pointerFrame)
        pointerFrame = null
        setIsReady(false)
        setIsRunning(false)
        reportTier(ESparkleTier.static)
        setIsWorkerEnabled(false)
      }

      const onWorkerError = (event: Event) => {
        event.preventDefault()
        abandonWorker()
      }

      worker.addEventListener('message', onWorkerMessage)
      worker.addEventListener('error', onWorkerError)
      worker.addEventListener('messageerror', onWorkerError)

      /** Gives each handshake step its own window, re-arming when the main thread was too busy to listen. */
      function armHandshake() {
        clearHandshakeTimer()
        const dueAt = performance.now() + WORKER_HANDSHAKE_TIMEOUT_MS
        handshakeTimer = window.setTimeout(() => {
          handshakeTimer = null
          if (isInitialized) return
          if (performance.now() - dueAt > WORKER_HANDSHAKE_STALL_MS) armHandshake()
          else abandonWorker()
        }, WORKER_HANDSHAKE_TIMEOUT_MS)
      }

      armHandshake()

      const sink: ISparkleFieldSink = {
        setViewport: (width, height, devicePixelRatio) => {
          pendingViewport = { width, height, devicePixelRatio }
          if (!isInitialized) {
            return
          }

          postToWorker({
            type: ESparkleWorkerInboundType.viewport,
            width,
            height,
            devicePixelRatio,
            generation: ++generation,
          })
        },
        setRunning: (isFieldRunning) => {
          isRunRequested = isFieldRunning

          if (isInitialized) {
            postToWorker({
              type: ESparkleWorkerInboundType.run,
              isRunning: isFieldRunning,
              generation: ++generation,
            })
          }

          return (
            isInitialized &&
            !isFailed &&
            isFieldRunning &&
            field.dataset.tier !== ESparkleTier.static
          )
        },
        setPointerTarget: (target) => {
          if (
            !isInitialized ||
            field.dataset.tier === ESparkleTier.low ||
            field.dataset.tier === ESparkleTier.static
          ) {
            return
          }

          latestPointer = target

          if (pointerFrame === null) {
            pointerFrame = window.requestAnimationFrame(flushPointer)
          }
        },
        beginExit: () => {
          if (isInitialized) {
            postToWorker({ type: ESparkleWorkerInboundType.exit })
          }
        },
        dispose: () => {
          if (isDisposed) return
          clearHandshakeTimer()

          if (pointerFrame !== null) {
            window.cancelAnimationFrame(pointerFrame)
            pointerFrame = null
          }

          worker.removeEventListener('message', onWorkerMessage)
          worker.removeEventListener('error', onWorkerError)
          worker.removeEventListener('messageerror', onWorkerError)
          if (!isFailed) {
            try {
              worker.postMessage({ type: ESparkleWorkerInboundType.destroy })
            } catch {
              /* Worker is already being released. */
            }
            worker.terminate()
          }
          isDisposed = true
        },
      }

      sinkRef.current = sink

      const stopObserving = observeSparkleField({
        field,
        sink,
        isPointerEnabled: !isReducedMotion,
        readRect: readFieldRect,
        markRectStale,
        onReady: markRectStale,
        onRunningChange: setIsRunning,
        resetSamples,
      })

      return () => {
        resetSamples()
        stopObserving()
        sinkRef.current = null
        canvas.remove()
      }
    }

    field.dataset.backend = 'main'
    reportTier(ESparkleTier.static)
    const context = canvas.getContext('2d', { alpha: true, desynchronized: true })

    if (!context) {
      return () => canvas.remove()
    }

    const controller: ISparkleController = createSparkleController({
      context,
      buildAtlas: (tier, devicePixelRatio) =>
        buildSparkleAtlas(createDomSpriteSurface, {
          devicePixelRatio,
          color: window.getComputedStyle(canvas).color,
          hasGlow: tier.hasGlow,
          glyphPaths: config.glyphPaths,
          glyphStrokeWidth: config.glyphStrokeWidth,
          glyphGlowRatio: config.glyphGlowRatio,
        }),
      resizeSurface: (widthPx, heightPx) => {
        canvas.width = Math.max(1, Math.round(widthPx))
        canvas.height = Math.max(1, Math.round(heightPx))
      },
      requestFrame: (callback) => window.requestAnimationFrame(callback),
      cancelFrame: (handle) => window.cancelAnimationFrame(handle),
      initialTier: ESparkleTier.static,
      config,
      isEntering: false,
      isSnow,
    })

    const sink: ISparkleFieldSink = {
      setViewport: (width, height, devicePixelRatio) =>
        controller.setViewport(width, height, devicePixelRatio),
      setRunning: (isFieldRunning) => {
        if (isFieldRunning) {
          controller.start()
        } else {
          controller.stop()
        }

        return controller.isRunning
      },
      setPointerTarget: (target) => controller.setPointerTarget(target),
      beginExit: () => controller.beginExit(),
      dispose: () => controller.destroy(),
    }

    sinkRef.current = sink

    const stopObserving = observeSparkleField({
      field,
      sink,
      isPointerEnabled: false,
      readRect: readFieldRect,
      markRectStale,
      onReady: () => setIsReady(true),
      onRunningChange: setIsRunning,
      resetSamples,
    })

    return () => {
      resetSamples()
      stopObserving()
      sinkRef.current = null
      canvas.remove()
    }
  }, [
    preset,
    rendererGeneration,
    isEntering,
    isReducedMotion,
    isWorkerEnabled,
    markRectStale,
    readFieldRect,
  ])

  // Told once, the moment the appearance moved on: the loop stops wrapping particles back into the
  // frame, so a snowfall runs out through the bottom instead of seeding new flakes over the top.
  useEffect(() => {
    const canvas = fieldRef.current?.querySelector('canvas')
    if (canvas) {
      if (isLeaving) delete canvas.dataset.testid
      else canvas.dataset.testid = 'home-sparkle-field'
    }
    if (isLeaving) {
      if (preset === ESparkleFieldPreset.snow) winterPerformance.resetSamples()
      sinkRef.current?.beginExit()
    }
  }, [isLeaving, preset])

  return (
    <div
      ref={fieldRef}
      className={styles.field}
      aria-hidden="true"
      data-motion="static"
      data-tier={ESparkleTier.static}
      data-backend="main"
      data-running="false"
      data-ready="false"
      data-preset={preset}
      data-leaving={isLeaving ? 'true' : undefined}
    />
  )
}

interface ISparkleFieldProps {
  /** Motion preset to drive the field with; the appearance picks sparkles or snow. */
  preset?: ESparkleFieldPreset
}

/** How long the outgoing preset stays mounted, which has to outlast the longest departure. */
const PRESET_CROSSFADE_MS = 4_400

interface ISparkleLayerState {
  /** Preset the layer draws. */
  preset: ESparkleFieldPreset
  /** Fresh renderer identity derived from the latest layer on each appearance change. */
  rendererGeneration: number
  /** Whether the field arrives rather than simply exists, fixed at creation; true for the first one too. */
  isEntering: boolean
}

/** Crossfades between presets: the previous field dims while the new one is revealed from the top. */
export const SparkleField = ({ preset = ESparkleFieldPreset.sparkles }: ISparkleFieldProps) => {
  const [layers, setLayers] = useState<ISparkleLayerState[]>([
    { preset, rendererGeneration: 0, isEntering: true },
  ])

  // Adjusted during render so the incoming preset joins the list in the same commit the switch
  // happens in, leaving the outgoing layer painting underneath instead of being torn out at once.
  // `isEntering` is settled here and never revised, since the layer reads it as it seeds itself.
  const latestLayer = layers.at(-1)
  if (latestLayer?.preset !== preset) {
    setLayers([
      ...layers.slice(-1),
      { preset, rendererGeneration: (latestLayer?.rendererGeneration ?? 0) + 1, isEntering: true },
    ])
  }

  // Drops the stale layer once it has finished dimming; re-armed on every switch, so toggling
  // mid-crossfade extends the overlap rather than cutting the previous one short.
  useEffect(() => {
    const handle = window.setTimeout(
      () =>
        setLayers((current) =>
          current.length > 1 ? current.filter((layer) => layer.preset === preset) : current,
        ),
      PRESET_CROSSFADE_MS,
    )

    return () => window.clearTimeout(handle)
  }, [preset])

  return (
    <>
      {layers.map((layer) => (
        <SparkleLayer
          key={layer.preset}
          preset={layer.preset}
          rendererGeneration={layer.rendererGeneration}
          isEntering={layer.isEntering}
          isLeaving={layer.preset !== preset}
        />
      ))}
    </>
  )
}

export default SparkleField

import {
  createSparkleController,
  ISparkleController,
} from '@/home-sections/Home/helpers/sparkleController'
import { buildSparkleAtlas } from '@/home-sections/Home/helpers/sparkleSprites'
import {
  ESparkleWorkerInboundType,
  ESparkleWorkerOutboundType,
  ISparkleRasterContext,
  ISpriteSurface,
  TSparkleWorkerInbound,
} from '@/home-sections/Home/types/home.type'

/** Worker RAF follows presentation when supported; timers target the engine's next deadline. */
const HAS_WORKER_RAF = typeof self.requestAnimationFrame === 'function'

/**
 * Schedules the next worker frame on the same clock the main thread would use. Timers go through
 * `self` so they resolve to the DOM's numeric handles rather than Node's `Timeout` object.
 */
const requestWorkerFrame = (callback: (timestamp: number) => void, delayMs = 0): number =>
  HAS_WORKER_RAF
    ? self.requestAnimationFrame(callback)
    : self.setTimeout(() => callback(performance.now()), delayMs)

/** Cancels a frame scheduled by {@link requestWorkerFrame}. */
const cancelWorkerFrame = (handle: number): void => {
  if (HAS_WORKER_RAF) self.cancelAnimationFrame(handle)
  else self.clearTimeout(handle)
}

/** Allocates an offscreen surface to bake one sprite frame into. */
const createOffscreenSpriteSurface = (size: number): ISpriteSurface | null => {
  const canvas = new OffscreenCanvas(size, size)
  const context: ISparkleRasterContext | null = canvas.getContext('2d')

  return context ? { image: canvas, context } : null
}

/** Controller driving the transferred surface, created once the host hands it over. */
let controller: ISparkleController | null = null

/** Transferred surface, held so a resize can retarget its backing store. */
let surface: OffscreenCanvas | null = null
/** Echoes the current activity window so queued older reports cannot affect admission. */
let generation = 0

/** Repeats current quality after a lifecycle change invalidates queued decisions. */
const reportTier: VoidFunction = () => {
  if (controller)
    postMessage({ type: ESparkleWorkerOutboundType.tier, tier: controller.tier, generation })
}

/** Adopts the transferred surface and stands the shared controller up around it. */
const onInit = (
  message: Extract<TSparkleWorkerInbound, { type: ESparkleWorkerInboundType.init }>,
): void => {
  surface = message.canvas

  const context = surface.getContext('2d', { alpha: true, desynchronized: true })

  if (!context) {
    throw new Error('Snow worker cannot create a 2D context.')
  }

  const target = surface

  controller = createSparkleController({
    context,
    buildAtlas: (tier, devicePixelRatio) =>
      buildSparkleAtlas(createOffscreenSpriteSurface, {
        devicePixelRatio,
        color: message.color,
        hasGlow: tier.hasGlow,
        glyphPaths: message.config.glyphPaths,
        glyphStrokeWidth: message.config.glyphStrokeWidth,
        glyphGlowRatio: message.config.glyphGlowRatio,
      }),
    resizeSurface: (widthPx, heightPx) => {
      target.width = Math.max(1, Math.round(widthPx))
      target.height = Math.max(1, Math.round(heightPx))
    },
    requestFrame: requestWorkerFrame,
    cancelFrame: cancelWorkerFrame,
    initialTier: message.tier,
    config: message.config,
    isEntering: message.isEntering,
    isSnow: message.isSnow,
    onTierChange: (tier) =>
      postMessage({ type: ESparkleWorkerOutboundType.tier, tier, generation }),
    onPerformance: (sample) =>
      postMessage({ type: ESparkleWorkerOutboundType.performance, sample, generation }),
  })

  controller.setViewport(message.width, message.height, message.devicePixelRatio)
  postMessage({ type: ESparkleWorkerOutboundType.initialized })
}

addEventListener('message', (event: MessageEvent<TSparkleWorkerInbound>) => {
  const message = event.data

  switch (message.type) {
    case ESparkleWorkerInboundType.init:
      onInit(message)

      return
    case ESparkleWorkerInboundType.viewport:
      generation = message.generation
      controller?.setViewport(message.width, message.height, message.devicePixelRatio)
      reportTier()

      return
    case ESparkleWorkerInboundType.pointer:
      controller?.setPointerTarget(message.position)

      return
    case ESparkleWorkerInboundType.run:
      generation = message.generation
      if (message.isRunning) {
        controller?.start()
      } else {
        controller?.stop()
      }
      reportTier()

      return
    case ESparkleWorkerInboundType.exit:
      controller?.beginExit()

      return
    case ESparkleWorkerInboundType.destroy:
      controller?.destroy()
      controller = null
      surface = null
  }
})

postMessage({ type: ESparkleWorkerOutboundType.ready })

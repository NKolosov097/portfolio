import {
  SPARKLE_FIELD_CONFIG,
  SPARKLE_GOVERNOR_THRESHOLDS,
  SPARKLE_TIERS,
  SNOW_TIERS,
  SNOW_POPULATION_STEP,
} from '@/constants/home.constants'
import { createSparkleEngine, ISparkleEngine } from '@/home-sections/Home/helpers/sparkleEngine'
import {
  createSparkleParticles,
  refitSparkleParticles,
  resolveSparkleParticleCount,
} from '@/home-sections/Home/helpers/sparkleField'
import { createSparkleGovernorState } from '@/home-sections/Home/helpers/sparkleGovernor'
import {
  ESparkleTier,
  IPointerPosition,
  ISparkleDrawContext,
  ISparkleFieldConfig,
  ISparkleParticle,
  ISparkleSpriteAtlas,
  ISparkleTierConfig,
  ISparkleViewport,
  ISparklePerformanceSample,
} from '@/home-sections/Home/types/home.type'

export interface ISparkleControllerOptions<TImage = CanvasImageSource> {
  /** Context the field is painted into. */
  context: ISparkleDrawContext<TImage>
  /** Rasterises an atlas for a tier and pixel ratio; platform-specific. */
  buildAtlas: (
    tier: ISparkleTierConfig,
    devicePixelRatio: number,
  ) => ISparkleSpriteAtlas<TImage> | null
  /** Resizes the backing store, in device pixels; platform-specific. */
  resizeSurface: (widthPx: number, heightPx: number) => void
  /** Schedules the next frame. */
  requestFrame: (callback: (timestamp: number) => void, delayMs?: number) => number
  /** Cancels a scheduled frame. */
  cancelFrame: (handle: number) => void
  /** Tier the field starts on, seeded from device signals. */
  initialTier: ESparkleTier
  /** Motion preset for the active appearance; defaults to the sparkle field's own tuning. */
  config?: ISparkleFieldConfig
  /** Whether this field replaces another, so its population arrives instead of simply existing. */
  isEntering?: boolean
  /** Explicit preset identity chooses gradual snow population and its low-tier desired count. */
  isSnow?: boolean
  /** Receives bounded worker quality evidence. */
  onPerformance?: (sample: ISparklePerformanceSample) => void
  /** Announces the active tier so the host can mirror it, for example in a DOM attribute. */
  onTierChange?: (tier: ESparkleTier) => void
  /** Random source for particle placement; injected so a field can be reproduced in tests. */
  random?: () => number
  /** Monotonic clock in milliseconds, forwarded to the engine so the governor can be driven deterministically in tests. */
  now?: () => number
}

export interface ISparkleController {
  /** Tier currently in force. */
  readonly tier: ESparkleTier
  /** Whether an animation loop is currently scheduled. */
  readonly isRunning: boolean
  /** Adopts a new field size and pixel ratio, refitting the population and the backing store. */
  setViewport(width: number, height: number, devicePixelRatio: number): void
  /** Forwards the raw pointer position, or `null` once it leaves the field. */
  setPointerTarget(target: IPointerPosition | null): void
  /** Runs the loop, or paints one still frame when the tier is terminal. */
  start(): void
  /** Halts the loop but keeps the field ready to resume. */
  stop(): void
  /** Lets the field run out of frame instead of looping, for a preset that is being replaced. */
  beginExit(): void
  /** Halts permanently and refuses all further work. */
  destroy(): void
}

/**
 * Owns everything around the frame loop: viewport changes, atlas rebuilds, particle refits and the
 * reaction to a tier decision. Both transports instantiate it identically.
 */
export const createSparkleController = <TImage = CanvasImageSource>(
  options: ISparkleControllerOptions<TImage>,
): ISparkleController => {
  /** Field size and tier-capped pixel ratio; mutated in place and shared with the engine. */
  const view: ISparkleViewport = { width: 0, height: 0, devicePixelRatio: 1 }
  /** Live particle population; mutated in place and shared with the engine. */
  const particles: ISparkleParticle[] = []
  /** Quality governor seeded on the tier the host resolved from device signals. */
  const governor = createSparkleGovernorState(options.initialTier)
  /** Motion tuning in force for this field's whole lifetime. */
  const config = options.config ?? SPARKLE_FIELD_CONFIG

  /** Frame loop for the current atlas and viewport, created once both are available. */
  let engine: ISparkleEngine<TImage> | null = null
  /** Most recently built sprite atlas, or `null` before the first successful build. */
  let atlas: ISparkleSpriteAtlas<TImage> | null = null
  /** Pixel ratio the current atlas was rasterised for, used to detect a real change. */
  let atlasPixelRatio = 0
  /** Tier the current atlas was rasterised for, used to detect a real change. */
  let atlasTier: ESparkleTier | null = null
  /** Whether `destroy()` has run; once true, every method becomes a no-op. */
  let isDestroyed = false
  /** Whether the host asked for the loop to run, so a later viewport can start it once ready. */
  let isStartRequested = false
  /** Device's uncapped pixel ratio, kept separately so a later tier can re-cap it instead of the already-capped value. */
  let physicalPixelRatio = 1
  /** Whether the field is running out of frame, kept here so an engine built later inherits it. */
  let isExiting = false

  /** Reads the preset's quality budget without relying on config object identity. */
  const readTier = (): ISparkleTierConfig =>
    (options.isSnow ? SNOW_TIERS : SPARKLE_TIERS)[governor.tier]

  /** Resolves the desired population while preserving visible snow during a budget change. */
  const readParticleCount = (): number =>
    resolveSparkleParticleCount(view.width, view.height, readTier(), config)

  /** Admits gradual snow growth only after a completed healthy animated window. */
  const onPerformance = (sample: ISparklePerformanceSample): void => {
    if (options.isSnow) {
      const sampleTier = SNOW_TIERS[sample.tier]
      const isHealthy =
        sampleTier.isAnimated &&
        !isExiting &&
        sample.frameMs <= (1_000 / sampleTier.maxFramesPerSecond) * 1.15 &&
        sample.workMs < SPARKLE_GOVERNOR_THRESHOLDS.healthyFrameMs

      engine?.setParticleTarget(
        Math.min(readParticleCount(), particles.length + (isHealthy ? SNOW_POPULATION_STEP : 0)),
      )
    }

    options.onPerformance?.(sample)
  }

  /** Rebuilds sprites only when backing resolution or quality changes. */
  const ensureAtlas = (): void => {
    const tier = readTier()

    if (atlas && atlasTier === governor.tier && atlasPixelRatio === view.devicePixelRatio) {
      return
    }

    atlas = options.buildAtlas(tier, view.devicePixelRatio)
    atlasTier = governor.tier
    atlasPixelRatio = view.devicePixelRatio

    if (atlas) {
      engine?.setAtlas(atlas)
    }
  }

  /** Refits quality while preserving the current field and single frame chain. */
  const applyTier = (tier: ESparkleTier): void => {
    if (isDestroyed) {
      return
    }

    governor.tier = tier
    engine?.resetTiming()
    view.devicePixelRatio = Math.min(physicalPixelRatio, readTier().maxDevicePixelRatio)

    options.resizeSurface(view.width * view.devicePixelRatio, view.height * view.devicePixelRatio)
    ensureAtlas()

    refitSparkleParticles(
      particles,
      { width: view.width, height: view.height },
      view.width,
      view.height,
      options.isSnow ? particles.length : Math.max(particles.length, readParticleCount()),
      config,
      options.random,
    )

    if (options.isSnow) {
      engine?.setParticleTarget(Math.min(particles.length, readParticleCount()))
    } else {
      engine?.setParticleTarget(readParticleCount(), 'fade')
    }

    options.onTierChange?.(tier)

    if (!readTier().isAnimated) {
      engine?.stop()
    }

    engine?.renderOnce()
  }

  /** Builds one engine once the viewport and sprite atlas are available. */
  const ensureEngine = (): void => {
    if (engine || !atlas) {
      return
    }

    engine = createSparkleEngine<TImage>({
      context: options.context,
      atlas,
      particles,
      view,
      config,
      governor,
      thresholds: SPARKLE_GOVERNOR_THRESHOLDS,
      requestFrame: options.requestFrame,
      cancelFrame: options.cancelFrame,
      onTierChange: applyTier,
      onPerformance,
      random: options.random,
      now: options.now,
    })

    if (isExiting) {
      engine.beginExit()
    }
  }

  return {
    get tier(): ESparkleTier {
      return governor.tier
    },
    get isRunning(): boolean {
      return engine?.isRunning ?? false
    },
    setViewport: (width: number, height: number, devicePixelRatio: number): void => {
      if (isDestroyed || width <= 0 || height <= 0) {
        return
      }

      const previous = { width: view.width, height: view.height }
      engine?.resetTiming()

      physicalPixelRatio = devicePixelRatio

      const scale = Math.min(devicePixelRatio, readTier().maxDevicePixelRatio)

      view.width = width
      view.height = height
      view.devicePixelRatio = scale

      options.resizeSurface(width * scale, height * scale)
      ensureAtlas()

      const count = readParticleCount()

      if (particles.length === 0) {
        particles.push(
          ...createSparkleParticles(
            width,
            height,
            options.isSnow ? Math.min(count, config.minParticleCount) : count,
            config,
            options.random,
            readTier().isAnimated && options.isEntering,
          ),
        )
      } else {
        refitSparkleParticles(
          particles,
          previous,
          width,
          height,
          options.isSnow ? particles.length : Math.max(particles.length, count),
          config,
          options.random,
        )
      }

      ensureEngine()
      if (options.isSnow) {
        engine?.setParticleTarget(Math.min(particles.length, count))
      } else {
        engine?.setParticleTarget(count, 'fade')
      }
      engine?.renderOnce()

      if (isStartRequested && readTier().isAnimated) {
        engine?.start()
      }
    },
    setPointerTarget: (target: IPointerPosition | null): void => {
      if (isDestroyed) {
        return
      }

      engine?.setPointerTarget(readTier().isSimplifiedMotion ? null : target)
    },
    start: (): void => {
      if (isDestroyed) {
        return
      }

      isStartRequested = true

      if (!engine) {
        return
      }

      if (readTier().isAnimated) {
        engine.start()

        return
      }

      engine.renderOnce()
    },
    stop: (): void => {
      isStartRequested = false
      engine?.stop()
    },
    beginExit: (): void => {
      isExiting = true
      engine?.beginExit()
    },
    destroy: (): void => {
      isDestroyed = true
      isStartRequested = false
      engine?.stop()
      engine = null
      atlas = null
      particles.length = 0
    },
  }
}

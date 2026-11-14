import {
  SNOW_SPAWN_INTERVAL_MS,
  SPARKLE_POPULATION_FADE_MS,
  SPARKLE_TIERS,
} from '@/constants/home.constants'
import {
  advanceSparkleParticle,
  advanceSparklePointer,
  advanceSparkleWind,
  clampSparkleFrameDelta,
  createSparkleInfluence,
  createSparkleParticle,
  createSparklePointer,
  createSparkleWind,
  readSparkleParticleMargin,
} from '@/home-sections/Home/helpers/sparkleField'
import {
  recordSparkleFrame,
  resetSparkleGovernor,
} from '@/home-sections/Home/helpers/sparkleGovernor'
import { renderSparkleField } from '@/home-sections/Home/helpers/sparkleRenderer'
import {
  ESparkleTier,
  IPointerPosition,
  ISparkleDrawContext,
  ISparkleFieldConfig,
  ISparkleGovernorState,
  ISparkleGovernorThresholds,
  ISparkleParticle,
  ISparkleSpriteAtlas,
  ISparkleViewport,
  ISparklePerformanceSample,
} from '@/home-sections/Home/types/home.type'

export interface ISparkleEngineOptions<TImage = CanvasImageSource> {
  /** Context the field is painted into. */
  context: ISparkleDrawContext<TImage>
  /** Sprite frames the renderer blits; replaced wholesale when the tier changes. */
  atlas: ISparkleSpriteAtlas<TImage>
  /** Live particle population, mutated in place by the loop. */
  particles: ISparkleParticle[]
  /** Field size and backing-store scale; mutated by the controller on resize. */
  view: ISparkleViewport
  /** Motion and interaction tuning. */
  config: ISparkleFieldConfig
  /** Governor state graded against every usable frame. */
  governor: ISparkleGovernorState
  /** Frame budgets the governor grades against. */
  thresholds: ISparkleGovernorThresholds
  /** Schedules the next frame; injected so the loop can be driven deterministically in tests. */
  requestFrame: (callback: (timestamp: number) => void, delayMs?: number) => number
  /** Cancels a scheduled frame. */
  cancelFrame: (handle: number) => void
  /** Announces a tier the governor decided on, so the host can rebuild the atlas and population. */
  onTierChange: (tier: ESparkleTier) => void
  /** Emits one summary per completed drawn-frame window. */
  onPerformance?: (sample: ISparklePerformanceSample) => void
  /** Random source for wind and speed re-targeting; injected so the loop is deterministic in tests. */
  random?: () => number
  /** Monotonic clock in milliseconds, injected so the governor can be driven deterministically in tests. */
  now?: () => number
}

export interface ISparkleEngine<TImage = CanvasImageSource> {
  /** Whether a frame is currently scheduled. */
  readonly isRunning: boolean
  /** Begins the loop; repeated calls are ignored so a double start cannot double the frame rate. */
  start(): void
  /** Cancels any scheduled frame and resets the timing baseline. */
  stop(): void
  /** Paints exactly one frame without scheduling another; used for the still tier and first paint. */
  renderOnce(): void
  /** Clears elapsed time and quality evidence after an activity boundary. */
  resetTiming: VoidFunction
  /** Points the field at a new raw pointer position, or `null` once the pointer leaves. */
  setPointerTarget(target: IPointerPosition | null): void
  /** Swaps in sprites rasterised for a new tier or device pixel ratio. */
  setAtlas(atlas: ISparkleSpriteAtlas<TImage>): void
  /** Manages density through offscreen snow retirement or a gradual sparkle fade. */
  setParticleTarget(count: number, retirementMode?: 'offscreen' | 'fade'): void
  /** Stops wrapping particles back in, so the field runs out of frame instead of looping forever. */
  beginExit(): void
}

/**
 * Owns the frame loop: advance, paint, grade. A frame reschedules only on its own handle, because
 * `onTierChange` may re-arm the loop synchronously and leave a second, orphaned frame chain running.
 */
export const createSparkleEngine = <TImage = CanvasImageSource>(
  options: ISparkleEngineOptions<TImage>,
): ISparkleEngine<TImage> => {
  const pointer = createSparklePointer()
  const influence = createSparkleInfluence()
  const random = options.random ?? Math.random
  const now = options.now ?? ((): number => performance.now())
  const wind = createSparkleWind(options.config, random)

  let atlas = options.atlas
  let isExiting = false
  let exitElapsedMs = 0
  let pointerTarget: IPointerPosition | null = null
  let frameHandle: number | null = null
  let lastTimestamp: number | null = null
  let nextDeadline: number | null = null
  let particleTarget: number | null = null
  let retirementMode: 'offscreen' | 'fade' = 'offscreen'
  let spawnElapsedMs = 0

  /** Keeps clocks and measurements from crossing an inactive or resized period. */
  const resetTiming: VoidFunction = () => {
    lastTimestamp = nextDeadline = null
    spawnElapsedMs = 0
    if (particleTarget !== null && retirementMode === 'offscreen') {
      particleTarget = Math.min(particleTarget, options.particles.length)
    }
    resetSparkleGovernor(options.governor)
  }

  /** Paints using the active tier's drawing budget. */
  const paint = (): void => {
    renderSparkleField(
      options.context,
      atlas,
      options.particles,
      pointer,
      options.view,
      options.config,
      influence,
      SPARKLE_TIERS[options.governor.tier].isSimplifiedMotion,
    )
  }

  /** Draws only at accumulated deadlines while preserving elapsed movement time. */
  const onFrame = (timestamp: number): void => {
    const handleAtEntry = frameHandle

    if (handleAtEntry === null) {
      return
    }

    const tier = SPARKLE_TIERS[options.governor.tier]
    if (!tier.isAnimated) {
      frameHandle = null
      return
    }
    const interval = 1_000 / tier.maxFramesPerSecond
    if (!Number.isFinite(timestamp) || (lastTimestamp !== null && timestamp < lastTimestamp)) {
      frameHandle = options.requestFrame(onFrame, interval)
      return
    }
    if (nextDeadline !== null && timestamp + 0.01 < nextDeadline) {
      frameHandle = options.requestFrame(onFrame, nextDeadline - timestamp)
      return
    }

    const rawDelta = lastTimestamp === null ? 0 : timestamp - lastTimestamp

    lastTimestamp = timestamp
    nextDeadline =
      nextDeadline === null
        ? timestamp + interval
        : nextDeadline +
          (Math.floor((Math.max(0, timestamp - nextDeadline) + 0.01) / interval) + 1) * interval

    const delta = clampSparkleFrameDelta(rawDelta, options.config.maxFrameDelta)
    const workStartedAt = now()

    advanceSparklePointer(
      pointer,
      tier.isSimplifiedMotion ? null : pointerTarget,
      options.config.pointerLerp,
    )
    advanceSparkleWind(wind, delta, options.config, random)

    // Ramped rather than applied whole, so a departing field accelerates out of frame instead of
    // snapping to its exit speed on the first frame after the appearance changed.
    let exitSpeedScale: number | null = null

    if (isExiting) {
      exitElapsedMs += delta
      exitSpeedScale =
        1 +
        (options.config.exitSpeedBoost - 1) * Math.min(1, exitElapsedMs / options.config.exitRampMs)
    }

    let remainingCount = options.particles.length
    let retainedCount = 0

    for (const particle of options.particles) {
      const margin =
        particleTarget === null || retirementMode === 'fade'
          ? undefined
          : readSparkleParticleMargin(particle, options.config, atlas.paddingFactor)
      const isRetiring =
        !isExiting &&
        retirementMode === 'offscreen' &&
        particleTarget !== null &&
        remainingCount > particleTarget
      const isFadingOut =
        retirementMode === 'fade' && particleTarget !== null && retainedCount >= particleTarget
      const entryAlpha = particle.entryAlpha
      const entryDelayMs = particle.entryDelayMs

      advanceSparkleParticle(
        particle,
        delta,
        options.view.width,
        options.view.height,
        options.config,
        wind,
        random,
        exitSpeedScale ?? (isRetiring ? 1 : null),
        tier.isSimplifiedMotion,
        margin,
      )

      if (retirementMode === 'fade' && particleTarget !== null) {
        const fadeStep = delta / SPARKLE_POPULATION_FADE_MS
        particle.populationAlpha = isFadingOut
          ? Math.max(0, particle.populationAlpha - fadeStep)
          : Math.min(1, particle.populationAlpha + fadeStep)

        if (isFadingOut) {
          // An unfinished entrance must not brighten a particle while its population weight falls.
          particle.entryAlpha = entryAlpha
          particle.entryDelayMs = entryDelayMs
        }

        if (particle.populationAlpha === 0) {
          continue
        }
      }

      if (
        isRetiring &&
        margin !== undefined &&
        (particle.x + margin < 0 ||
          particle.x - margin > options.view.width ||
          particle.y - margin > options.view.height ||
          (!particle.isFallingIn && particle.y + margin < 0))
      ) {
        remainingCount -= 1
        continue
      }

      options.particles[retainedCount] = particle
      retainedCount += 1
    }

    options.particles.length = retainedCount

    if (
      !isExiting &&
      retirementMode === 'offscreen' &&
      particleTarget !== null &&
      particleTarget > options.particles.length
    ) {
      spawnElapsedMs += delta

      if (spawnElapsedMs >= SNOW_SPAWN_INTERVAL_MS) {
        const particle = createSparkleParticle(
          options.view.width,
          options.view.height,
          options.config,
          random,
        )
        particle.y = -readSparkleParticleMargin(particle, options.config, atlas.paddingFactor) - 1
        particle.isFallingIn = true
        options.particles.push(particle)
        spawnElapsedMs = 0
      }
    } else {
      spawnElapsedMs = 0
    }

    paint()

    const workDurationMs = now() - workStartedAt

    if (rawDelta > 0) {
      const nextTier = recordSparkleFrame(
        options.governor,
        workDurationMs,
        options.thresholds,
        rawDelta,
        options.onPerformance,
      )

      if (nextTier) {
        options.onTierChange(nextTier)
      }
    }

    if (frameHandle === handleAtEntry) {
      frameHandle = options.requestFrame(
        onFrame,
        Math.max(0, (nextDeadline ?? timestamp + interval) - timestamp - workDurationMs),
      )
    }
  }

  return {
    get isRunning(): boolean {
      return frameHandle !== null
    },
    start: (): void => {
      if (frameHandle !== null) {
        return
      }

      resetTiming()
      frameHandle = options.requestFrame(onFrame)
    },
    stop: (): void => {
      if (frameHandle !== null) options.cancelFrame(frameHandle)
      frameHandle = null
      resetTiming()
    },
    renderOnce: paint,
    resetTiming,
    setPointerTarget: (target: IPointerPosition | null): void => {
      pointerTarget = target
    },
    setAtlas: (next: ISparkleSpriteAtlas<TImage>): void => {
      atlas = next
    },
    setParticleTarget: (count: number, mode: 'offscreen' | 'fade' = 'offscreen'): void => {
      if (!Number.isFinite(count) || count < 0) {
        return
      }

      particleTarget = Math.floor(Math.min(count, Number.MAX_SAFE_INTEGER))
      retirementMode = mode
      if (particleTarget <= options.particles.length) {
        spawnElapsedMs = 0
      }
    },
    beginExit: (): void => {
      isExiting = true
    },
  }
}

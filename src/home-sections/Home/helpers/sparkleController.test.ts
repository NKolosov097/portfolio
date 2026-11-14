import { describe, expect, it, vi } from 'vitest'

import {
  SNOW_FIELD_CONFIG,
  SNOW_POPULATION_STEP,
  SPARKLE_GOVERNOR_THRESHOLDS,
  SPARKLE_FIELD_CONFIG,
  SPARKLE_TIERS,
} from '@/constants/home.constants'
import { createSparkleController } from '@/home-sections/Home/helpers/sparkleController'
import {
  ESparkleTier,
  ISparkleDrawContext,
  ISparkleFieldConfig,
  ISparkleSpriteAtlas,
  ISparkleTierConfig,
} from '@/home-sections/Home/types/home.type'

/**
 * Hand-driven frame scheduler. Each callback re-registers itself, so the pending
 * set is drained into a snapshot before it is invoked - iterating the live list
 * would never terminate.
 */
const createManualScheduler = () => {
  const pending = new Map<number, (timestamp: number) => void>()
  let nextHandle = 1

  return {
    requestFrame: (callback: (timestamp: number) => void): number => {
      const handle = nextHandle
      nextHandle += 1
      pending.set(handle, callback)

      return handle
    },
    cancelFrame: (handle: number): void => {
      pending.delete(handle)
    },
    step: (timestamp: number): void => {
      const entries = [...pending.values()]
      pending.clear()

      for (const callback of entries) {
        callback(timestamp)
      }
    },
  }
}

/** Deterministic stand-in for the engine's clock: each call advances by a fixed step, so a frame's measured work duration is exactly `stepMs`. */
const createSteppingNow = (stepMs: number): (() => number) => {
  let current = 0

  return () => {
    current += stepMs

    return current
  }
}

/** Captures surface, atlas and drawing changes from the shared controller. */
const createHarness = (
  initialTier: ESparkleTier = ESparkleTier.high,
  now?: () => number,
  isSnow = false,
  isEntering = false,
  config?: ISparkleFieldConfig,
) => {
  const scheduler = createManualScheduler()
  const resizes: Array<{ width: number; height: number }> = []
  const atlasRequests: Array<{ tier: ISparkleTierConfig; devicePixelRatio: number }> = []
  const onTierChange = vi.fn()
  const onPerformance = vi.fn()
  const frames: Array<
    Array<{ x: number; y: number; alpha: number; orientation: [number, number, number, number] }>
  > = []

  let drawCount = 0
  let x = 0
  let y = 0
  let orientation: [number, number, number, number] = [1, 0, 0, 1]

  const context: ISparkleDrawContext<string> = {
    globalAlpha: 1,
    clearRect: () => {
      frames.push([])
    },
    drawImage: () => {
      drawCount += 1
      frames.at(-1)?.push({ x, y, alpha: context.globalAlpha, orientation })
    },
    setTransform: (a, b, c, d, nextX, nextY) => {
      orientation = [a, b, c, d]
      x = nextX
      y = nextY
    },
  }

  const buildAtlas = (
    tier: ISparkleTierConfig,
    devicePixelRatio: number,
  ): ISparkleSpriteAtlas<string> | null => {
    atlasRequests.push({ tier, devicePixelRatio })

    return { frames: [['frame-0']], bucketSizes: [8], paddingFactor: 1.5 }
  }

  const controller = createSparkleController<string>({
    context,
    buildAtlas,
    resizeSurface: (width, height) => {
      resizes.push({ width, height })
    },
    requestFrame: scheduler.requestFrame,
    cancelFrame: scheduler.cancelFrame,
    initialTier,
    isSnow,
    isEntering,
    config: config ?? (isSnow ? SNOW_FIELD_CONFIG : undefined),
    onTierChange,
    onPerformance,
    random: () => 0.5,
    now,
  })

  return {
    controller,
    resizes,
    atlasRequests,
    onTierChange,
    onPerformance,
    frames,
    scheduler,
    get drawCount(): number {
      return drawCount
    },
  }
}

describe('createSparkleController', () => {
  it.each([ESparkleTier.high, ESparkleTier.medium])(
    'starts %s snow sparsely and admits at most five flakes after a healthy window',
    (tier) => {
      const harness = createHarness(tier, () => 0, true)
      harness.controller.setViewport(2_000, 2_000, 1)
      expect(harness.frames.at(-1)).toHaveLength(30)
      harness.controller.start()
      for (let frame = 0; frame <= 60; frame += 1) harness.scheduler.step((frame * 1_000) / 60)
      expect(harness.frames.at(-1)).toHaveLength(30)
      expect(harness.onPerformance).toHaveBeenCalledExactlyOnceWith({
        tier,
        frameMs: expect.closeTo(1_000 / 60),
        workMs: 0,
      })
      for (let frame = 61; frame <= 119; frame += 1) harness.scheduler.step((frame * 1_000) / 60)
      const counts = harness.frames.map((frame) => frame.length)
      expect(Math.max(...counts)).toBeLessThanOrEqual(30 + SNOW_POPULATION_STEP)
      expect(harness.frames.at(-1)?.length).toBeGreaterThan(30)
      for (let index = 1; index < counts.length; index += 1) {
        expect(counts[index] - counts[index - 1]).toBeLessThanOrEqual(1)
      }
    },
  )

  it.each([3, 5])('does not grow after a non-healthy %s ms work window', (workMs) => {
    const harness = createHarness(ESparkleTier.high, createSteppingNow(workMs), true)
    harness.controller.setViewport(2_000, 2_000, 1)
    harness.controller.start()
    for (let frame = 0; frame <= 119; frame += 1) harness.scheduler.step((frame * 1_000) / 60)
    expect(harness.frames.at(-1)).toHaveLength(30)
    expect(harness.onPerformance).toHaveBeenCalledTimes(1)
  })

  it('does not grow on poor delivery even when CPU work is healthy', () => {
    const harness = createHarness(ESparkleTier.high, () => 0, true)
    harness.controller.setViewport(2_000, 2_000, 1)
    harness.controller.start()
    for (let frame = 0; frame <= 119; frame += 1) harness.scheduler.step(frame * 20)
    expect(harness.frames.at(-1)).toHaveLength(30)
    expect(harness.controller.tier).toBe(ESparkleTier.high)
  })

  it.each(['resize', 'pause', 'exit'] as const)(
    'discards an unused healthy growth allowance on %s',
    (boundary) => {
      const harness = createHarness(ESparkleTier.high, () => 0, true)
      harness.controller.setViewport(2_000, 2_000, 1)
      harness.controller.start()
      for (let frame = 0; frame <= 60; frame += 1) harness.scheduler.step((frame * 1_000) / 60)
      if (boundary === 'resize') harness.controller.setViewport(1_800, 1_800, 1)
      if (boundary === 'pause') {
        harness.controller.stop()
        harness.controller.start()
      }
      if (boundary === 'exit') harness.controller.beginExit()
      for (let frame = 61; frame <= 119; frame += 1) harness.scheduler.step((frame * 1_000) / 60)
      expect(harness.frames.at(-1)).toHaveLength(30)
    },
  )

  it('rescales existing snow without trimming or bulk-filling on viewport changes', () => {
    const harness = createHarness(ESparkleTier.high, () => 0, true)
    harness.controller.setViewport(2_000, 2_000, 1)
    const before = harness.frames.at(-1)
    harness.controller.setViewport(1_000, 500, 1)
    const smaller = harness.frames.at(-1)
    expect(smaller).toEqual(
      before?.map((particle) => ({ ...particle, x: particle.x / 2, y: particle.y / 4 })),
    )
    harness.controller.setViewport(4_000, 4_000, 1)
    expect(harness.frames.at(-1)).toHaveLength(30)
  })

  it.each([true, false])(
    'freezes an over-budget composition and unfinished fades when static (snow=%s)',
    (isSnow) => {
      let workMs = 0
      let clock = 0
      const harness = createHarness(
        ESparkleTier.high,
        () => {
          clock += workMs
          return clock
        },
        isSnow,
        true,
        {
          ...(isSnow ? SNOW_FIELD_CONFIG : SPARKLE_FIELD_CONFIG),
          maxFrameDelta: isSnow ? SNOW_FIELD_CONFIG.maxFrameDelta : 1,
          minDriftSpeed: 0,
          maxDriftSpeed: 0,
          maxWindSpeed: 0,
          entryStaggerMs: 1,
          entryFadeMs: 100_000,
          entrySpawnAboveRatio: 0.8,
        },
      )
      harness.controller.setViewport(2_000, 2_000, 1)
      harness.controller.start()
      for (let frame = 0; frame <= 119; frame += 1) harness.scheduler.step((frame * 1_000) / 60)
      expect(harness.frames.at(-1)?.length).toBeGreaterThan(30)
      workMs = SPARKLE_GOVERNOR_THRESHOLDS.criticalFrameMs + 1
      for (let frame = 120; frame <= 600 && harness.controller.isRunning; frame += 1) {
        harness.scheduler.step((frame * 1_000) / 60)
      }
      expect(harness.controller.tier).toBe(ESparkleTier.static)
      expect(harness.controller.isRunning).toBe(false)
      const frozen = harness.frames.at(-1)
      expect(frozen).toEqual(harness.frames.at(-2))
      expect(frozen?.length).toBeGreaterThan(30)
      if (!isSnow)
        expect(frozen?.length).toBeGreaterThan(SPARKLE_TIERS[ESparkleTier.static].maxParticleCount)
      expect(frozen?.some((particle) => particle.y < 0)).toBe(true)
      expect(frozen?.some((particle) => particle.alpha < 0.2)).toBe(true)
      const paintCount = harness.frames.length
      harness.scheduler.step(100_000)
      expect(harness.frames).toHaveLength(paintCount)
    },
  )

  it.each([
    [ESparkleTier.high, ESparkleTier.medium, true],
    [ESparkleTier.medium, ESparkleTier.low, true],
    [ESparkleTier.high, ESparkleTier.medium, false],
    [ESparkleTier.medium, ESparkleTier.low, false],
  ] as const)(
    'preserves the synchronous repaint from %s to %s (snow=%s)',
    (initialTier, nextTier, isSnow) => {
      const harness = createHarness(
        initialTier,
        createSteppingNow(20),
        isSnow,
        false,
        isSnow ? undefined : { ...SPARKLE_FIELD_CONFIG, twinkleDepth: 0 },
      )
      harness.controller.setViewport(2_000, 2_000, 1)
      harness.controller.start()
      for (let frame = 0; frame < 60; frame += 1) harness.scheduler.step((frame * 1_000) / 60)
      const before = harness.frames.length
      harness.scheduler.step(1_000)
      expect(harness.controller.tier).toBe(nextTier)
      expect(harness.frames).toHaveLength(before + 2)
      expect(harness.frames.at(-1)).toEqual(harness.frames.at(-2))
      if (!isSnow) {
        const unchanged = harness.frames.at(-1) ?? []
        for (let frame = 61; frame <= 75; frame += 1) harness.scheduler.step((frame * 1_000) / 60)
        const intermediate = harness.frames.at(-1) ?? []
        expect(intermediate).toHaveLength(unchanged.length)
        expect(intermediate.at(-1)?.alpha).toBeLessThan(unchanged.at(-1)?.alpha ?? 0)
        expect(intermediate[0].alpha).toBe(unchanged[0].alpha)
        for (let frame = 76; frame <= 90; frame += 1) harness.scheduler.step((frame * 1_000) / 60)
        expect(harness.frames.at(-1)).toHaveLength(SPARKLE_TIERS[nextTier].maxParticleCount)
      }
    },
  )

  it('retains visible sparkles on viewport shrink and removes them only after fading', () => {
    const harness = createHarness(ESparkleTier.medium, () => 0, false, false, {
      ...SPARKLE_FIELD_CONFIG,
      twinkleDepth: 0,
    })
    harness.controller.setViewport(2_000, 2_000, 1)
    const before = harness.frames.at(-1) ?? []
    expect(before).toHaveLength(120)
    harness.controller.setViewport(600, 400, 1)
    expect(harness.frames.at(-1)).toEqual(
      before.map((particle) => ({ ...particle, x: particle.x * 0.3, y: particle.y * 0.2 })),
    )
    harness.controller.start()
    for (let timestamp = 0; timestamp <= 200; timestamp += 50) harness.scheduler.step(timestamp)
    expect(harness.frames.at(-1)).toHaveLength(120)
    expect(harness.frames.at(-1)?.[27].alpha).toBeCloseTo(before[27].alpha * 0.5)
    for (let timestamp = 250; timestamp <= 400; timestamp += 50) harness.scheduler.step(timestamp)
    expect(harness.frames.at(-1)).toHaveLength(27)
  })

  it.each([ESparkleTier.low, ESparkleTier.static])(
    'starts %s snow with thirty particles and one device pixel per CSS pixel',
    (tier) => {
      const harness = createHarness(tier, () => 0, true)
      harness.controller.setViewport(2_000, 2_000, 3)
      expect(harness.drawCount).toBe(30)
      expect(harness.resizes.at(-1)).toEqual({ width: 2_000, height: 2_000 })
    },
  )

  it('paints static snow visibly even when entry was requested', () => {
    const harness = createHarness(ESparkleTier.static, () => 0, true, true)
    harness.controller.setViewport(2_000, 2_000, 3)
    expect(harness.drawCount).toBe(30)
    harness.controller.start()
    expect(harness.controller.isRunning).toBe(false)
  })

  it('discards pre-resize CPU and cadence windows before grading the new viewport', () => {
    const harness = createHarness(ESparkleTier.high, createSteppingNow(20))
    harness.controller.setViewport(600, 400, 1)
    harness.controller.start()
    for (let frame = 0; frame < 60; frame += 1) harness.scheduler.step((frame * 1_000) / 60)
    harness.controller.setViewport(800, 500, 1)
    for (let frame = 60; frame < 120; frame += 1) harness.scheduler.step((frame * 1_000) / 60)
    expect(harness.controller.tier).toBe(ESparkleTier.high)
    harness.scheduler.step((120 * 1_000) / 60)
    expect(harness.controller.tier).toBe(ESparkleTier.medium)
  })
  it('sizes the backing store by the tier-capped pixel ratio', () => {
    const harness = createHarness(ESparkleTier.low)

    harness.controller.setViewport(600, 400, 3)

    expect(harness.resizes.at(-1)).toEqual({
      width: 600 * SPARKLE_TIERS[ESparkleTier.low].maxDevicePixelRatio,
      height: 400 * SPARKLE_TIERS[ESparkleTier.low].maxDevicePixelRatio,
    })
  })

  it('honours a device pixel ratio below the tier cap', () => {
    const harness = createHarness(ESparkleTier.high)

    harness.controller.setViewport(600, 400, 1)

    expect(harness.resizes.at(-1)).toEqual({ width: 600, height: 400 })
  })

  it('paints once as soon as it has a viewport', () => {
    const harness = createHarness()

    harness.controller.setViewport(600, 400, 1)

    expect(harness.drawCount).toBeGreaterThan(0)
  })

  it('does nothing at all for a collapsed container', () => {
    const harness = createHarness()

    harness.controller.setViewport(0, 0, 1)
    harness.controller.start()

    expect(harness.resizes).toHaveLength(0)
    expect(harness.controller.isRunning).toBe(false)
  })

  it('rebuilds the atlas only when the pixel ratio actually changes', () => {
    const harness = createHarness()

    harness.controller.setViewport(600, 400, 2)
    const afterFirst = harness.atlasRequests.length

    harness.controller.setViewport(800, 500, 2)

    expect(harness.atlasRequests).toHaveLength(afterFirst)

    harness.controller.setViewport(800, 500, 1)

    expect(harness.atlasRequests.length).toBeGreaterThan(afterFirst)
  })

  it('runs a loop on an animated tier', () => {
    const harness = createHarness(ESparkleTier.high)

    harness.controller.setViewport(600, 400, 1)
    harness.controller.start()

    expect(harness.controller.isRunning).toBe(true)
  })

  it('paints a still frame instead of looping on the terminal tier', () => {
    const harness = createHarness(ESparkleTier.static)

    harness.controller.setViewport(600, 400, 1)
    harness.controller.start()

    expect(harness.controller.isRunning).toBe(false)
    expect(harness.drawCount).toBeGreaterThan(0)
  })

  it('drops a tier and tells its host once frames are consistently slow', () => {
    const now = createSteppingNow(SPARKLE_GOVERNOR_THRESHOLDS.degradedFrameMs + 2)
    const harness = createHarness(ESparkleTier.high, now)

    harness.controller.setViewport(600, 400, 2)
    harness.controller.start()

    for (let frame = 0; frame <= SPARKLE_GOVERNOR_THRESHOLDS.windowSize + 1; frame += 1) {
      harness.scheduler.step((frame * 1_000) / 60)
    }

    expect(harness.controller.tier).toBe(ESparkleTier.medium)
    expect(harness.onTierChange).toHaveBeenCalledWith(ESparkleTier.medium)
  })

  it('recaps the pixel ratio when a tier change tightens the cap', () => {
    const now = createSteppingNow(SPARKLE_GOVERNOR_THRESHOLDS.degradedFrameMs + 2)
    const harness = createHarness(ESparkleTier.high, now)

    harness.controller.setViewport(600, 400, 3)

    expect(harness.resizes.at(-1)).toEqual({ width: 1_200, height: 800 })

    harness.controller.start()

    for (let frame = 0; frame <= SPARKLE_GOVERNOR_THRESHOLDS.windowSize + 1; frame += 1) {
      harness.scheduler.step((frame * 1_000) / 60)
    }

    expect(harness.resizes.at(-1)).toEqual({ width: 900, height: 600 })
  })

  it('restores the physical pixel ratio when the tier recovers', () => {
    const harness = createHarness(ESparkleTier.low, () => 1)

    harness.controller.setViewport(600, 400, 2)

    expect(harness.resizes.at(-1)).toEqual({ width: 600, height: 400 })

    harness.controller.start()

    for (let frame = 0; frame <= SPARKLE_GOVERNOR_THRESHOLDS.upgradeAfterFrames + 1; frame += 1) {
      harness.scheduler.step((frame * 1_000) / 30)
    }

    expect(harness.controller.tier).toBe(ESparkleTier.medium)
    expect(harness.resizes.at(-1)).toEqual({ width: 900, height: 600 })
  })

  it('stops cleanly and stays stopped after destroy', () => {
    const harness = createHarness()

    harness.controller.setViewport(600, 400, 1)
    harness.controller.start()
    harness.controller.destroy()

    expect(harness.controller.isRunning).toBe(false)

    harness.controller.start()

    expect(harness.controller.isRunning).toBe(false)
  })

  it('ignores a viewport update after destroy', () => {
    const harness = createHarness()

    harness.controller.setViewport(600, 400, 1)
    harness.controller.destroy()

    const afterDestroy = harness.resizes.length

    harness.controller.setViewport(900, 700, 1)

    expect(harness.resizes).toHaveLength(afterDestroy)
  })

  it('tolerates a pointer update before the first viewport arrives', () => {
    const harness = createHarness()

    expect(() => harness.controller.setPointerTarget({ x: 10, y: 10 })).not.toThrow()
  })
})

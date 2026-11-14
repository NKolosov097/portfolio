import { describe, expect, it, vi } from 'vitest'

import {
  SNOW_FIELD_CONFIG,
  SNOW_SPAWN_INTERVAL_MS,
  SPARKLE_FIELD_CONFIG,
  SPARKLE_GOVERNOR_THRESHOLDS,
  SPARKLE_POPULATION_FADE_MS,
} from '@/constants/home.constants'
import { createSparkleEngine, ISparkleEngine } from '@/home-sections/Home/helpers/sparkleEngine'
import {
  createSparkleParticles,
  readSparkleParticleMargin,
} from '@/home-sections/Home/helpers/sparkleField'
import { createSparkleGovernorState } from '@/home-sections/Home/helpers/sparkleGovernor'
import {
  ESparkleTier,
  ISparkleDrawContext,
  ISparkleFieldConfig,
  ISparkleSpriteAtlas,
} from '@/home-sections/Home/types/home.type'

/** Deterministic stand-in for `Math.random`, cycling through fixed draws so wind retargeting is reproducible. */
const createSequenceRandom = (values: number[]): (() => number) => {
  let index = 0

  return () => {
    const value = values[index % values.length]
    index += 1

    return value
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

/** Hand-driven frame scheduler, so the loop can be stepped deterministically. */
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
    get pendingCount(): number {
      return pending.size
    },
    step: (timestamp: number): void => {
      const entries = [...pending.entries()]
      pending.clear()

      for (const [, callback] of entries) {
        callback(timestamp)
      }
    },
  }
}

/** Records drawing without requiring an actual canvas implementation. */
const createCountingContext = () => {
  let drawCount = 0
  let clearCount = 0

  const context: ISparkleDrawContext<string> = {
    globalAlpha: 1,
    clearRect: () => {
      clearCount += 1
    },
    drawImage: () => {
      drawCount += 1
    },
    setTransform: () => {},
  }

  return {
    context,
    get drawCount(): number {
      return drawCount
    },
    get clearCount(): number {
      return clearCount
    },
  }
}

/** Supplies one reusable sprite to the engine harness. */
const createTestAtlas = (): ISparkleSpriteAtlas<string> => ({
  frames: [['a-0']],
  bucketSizes: [8],
  paddingFactor: 1.5,
})

/** Builds an imperative engine with observable drawing and reporting. */
const createEngineHarness = (
  tier: ESparkleTier = ESparkleTier.high,
  now?: () => number,
  config = SPARKLE_FIELD_CONFIG,
) => {
  const scheduler = createManualScheduler()
  const painter = createCountingContext()
  const particles = createSparkleParticles(600, 400, 10, config, () => 0.5)
  const onTierChange = vi.fn()
  const onPerformance = vi.fn()
  const engine = createSparkleEngine({
    context: painter.context,
    atlas: createTestAtlas(),
    particles,
    view: { width: 600, height: 400, devicePixelRatio: 1 },
    config,
    governor: createSparkleGovernorState(tier),
    thresholds: SPARKLE_GOVERNOR_THRESHOLDS,
    requestFrame: scheduler.requestFrame,
    cancelFrame: scheduler.cancelFrame,
    onTierChange,
    onPerformance,
    now,
    random: () => 0.5,
  })

  return { scheduler, painter, particles, engine, onTierChange, onPerformance }
}

describe('createSparkleEngine', () => {
  it('fades the surplus tail before removing it in place despite repeated requests', () => {
    const { engine, scheduler, particles } = createEngineHarness(ESparkleTier.high, () => 0)
    const retained = particles.slice(0, 6)
    const retiring = particles[6]
    engine.setParticleTarget(6, 'fade')
    engine.renderOnce()
    expect(particles).toHaveLength(10)
    expect(retiring.populationAlpha).toBe(1)
    engine.start()
    scheduler.step(0)
    for (let timestamp = 50; timestamp <= SPARKLE_POPULATION_FADE_MS; timestamp += 50) {
      engine.setParticleTarget(6, 'fade')
      scheduler.step(timestamp)
      if (timestamp === SPARKLE_POPULATION_FADE_MS / 2) {
        expect(particles).toHaveLength(10)
        expect(retiring.populationAlpha).toBeCloseTo(0.5)
        expect(retained.every((particle) => particle.populationAlpha === 1)).toBe(true)
      }
    }
    expect(particles).toEqual(retained)
    expect(retiring.populationAlpha).toBe(0)
  })

  it('accepts a zero fade target and removes the full population only after fading', () => {
    const { engine, scheduler, particles } = createEngineHarness(ESparkleTier.high, () => 0)
    engine.setParticleTarget(0, 'fade')
    engine.start()
    scheduler.step(0)
    expect(particles).toHaveLength(10)
    for (let timestamp = 50; timestamp <= SPARKLE_POPULATION_FADE_MS; timestamp += 50) {
      scheduler.step(timestamp)
    }
    expect(particles).toHaveLength(0)
  })

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1])(
    'rejects invalid fade target %s',
    (target) => {
      const { engine, scheduler, particles } = createEngineHarness(ESparkleTier.high, () => 0)
      engine.setParticleTarget(target, 'fade')
      engine.start()
      for (let timestamp = 0; timestamp <= 500; timestamp += 50) scheduler.step(timestamp)
      expect(particles).toHaveLength(10)
      expect(particles.every((particle) => particle.populationAlpha === 1)).toBe(true)
    },
  )

  it('recovers partly faded particles gradually without resetting repeated target requests', () => {
    const { engine, scheduler, particles } = createEngineHarness(ESparkleTier.high, () => 0)
    const recovering = particles[9]
    engine.setParticleTarget(6, 'fade')
    engine.start()
    for (let timestamp = 0; timestamp <= 200; timestamp += 50) scheduler.step(timestamp)
    expect(recovering.populationAlpha).toBeCloseTo(0.5)
    engine.setParticleTarget(10, 'fade')
    expect(recovering.populationAlpha).toBeCloseTo(0.5)
    scheduler.step(250)
    expect(recovering.populationAlpha).toBeCloseTo(0.625)
    for (let timestamp = 300; timestamp <= 400; timestamp += 50) {
      engine.setParticleTarget(10, 'fade')
      scheduler.step(timestamp)
    }
    expect(particles).toHaveLength(10)
    expect(recovering.populationAlpha).toBe(1)
  })

  it.each(['stop', 'resetTiming'] as const)(
    'preserves fade progress across %s without catch-up',
    (boundary) => {
      const { engine, scheduler, particles } = createEngineHarness(ESparkleTier.high, () => 0)
      const retiring = particles[9]
      engine.setParticleTarget(9, 'fade')
      engine.start()
      for (let timestamp = 0; timestamp <= 200; timestamp += 50) scheduler.step(timestamp)
      expect(retiring.populationAlpha).toBeCloseTo(0.5)
      engine[boundary]()
      engine.start()
      scheduler.step(10_000)
      expect(retiring.populationAlpha).toBeCloseTo(0.5)
      scheduler.step(10_050)
      expect(retiring.populationAlpha).toBeCloseTo(0.375)
      expect(particles).toHaveLength(10)
    },
  )

  it('holds entry fade and delay unchanged while a particle retires', () => {
    const { engine, scheduler, particles } = createEngineHarness(ESparkleTier.high, () => 0)
    const retiring = particles[9]
    retiring.entryAlpha = 0.25
    retiring.entryDelayMs = 20
    engine.setParticleTarget(9, 'fade')
    engine.start()
    scheduler.step(0)
    scheduler.step(50)
    expect(retiring).toMatchObject({ entryAlpha: 0.25, entryDelayMs: 20, populationAlpha: 0.875 })
    engine.setParticleTarget(10, 'fade')
    scheduler.step(100)
    expect(retiring.entryAlpha).toBeGreaterThan(0.25)
    expect(retiring.entryDelayMs).toBe(-30)
  })

  it('keeps ordinary wrapping while fading instead of using offscreen retirement', () => {
    const { engine, scheduler, particles } = createEngineHarness(ESparkleTier.high, () => 0)
    const retiring = particles[9]
    retiring.y = 2_000
    engine.setParticleTarget(9, 'fade')
    engine.start()
    scheduler.step(0)
    scheduler.step(50)
    expect(particles).toHaveLength(10)
    expect(retiring.y).toBeLessThan(400)
    expect(retiring.populationAlpha).toBeCloseTo(0.875)
  })

  it('finishes pending fades during a whole-layer exit without admitting offscreen births', () => {
    const { engine, scheduler, particles } = createEngineHarness(ESparkleTier.high, () => 0)
    engine.setParticleTarget(9, 'fade')
    engine.start()
    for (let timestamp = 0; timestamp <= 200; timestamp += 50) scheduler.step(timestamp)
    engine.beginExit()
    for (let timestamp = 250; timestamp <= 500; timestamp += 50) scheduler.step(timestamp)
    expect(particles).toHaveLength(9)
    engine.setParticleTarget(15, 'fade')
    for (let timestamp = 550; timestamp <= 900; timestamp += 50) scheduler.step(timestamp)
    expect(particles).toHaveLength(9)
  })

  it('admits one fully offscreen flake per active interval and stops at the managed target', () => {
    const { engine, scheduler, particles } = createEngineHarness(
      ESparkleTier.high,
      () => 0,
      SNOW_FIELD_CONFIG,
    )
    engine.start()
    scheduler.step(0)
    engine.setParticleTarget(12.9)
    for (let timestamp = 50; timestamp < SNOW_SPAWN_INTERVAL_MS; timestamp += 50) {
      scheduler.step(timestamp)
    }
    expect(particles).toHaveLength(10)
    scheduler.step(SNOW_SPAWN_INTERVAL_MS)
    expect(particles).toHaveLength(11)
    const born = particles[10]
    expect(born.y + readSparkleParticleMargin(born, SNOW_FIELD_CONFIG, 1.5)).toBeLessThan(0)
    expect(born).toMatchObject({ entryAlpha: 1, entryDelayMs: 0, isFallingIn: true })
    scheduler.step(10_000)
    expect(particles).toHaveLength(11)
    scheduler.step(10_050)
    scheduler.step(10_100)
    scheduler.step(10_150)
    expect(particles).toHaveLength(12)
    for (let timestamp = 10_200; timestamp <= 10_600; timestamp += 50) scheduler.step(timestamp)
    expect(particles).toHaveLength(12)
  })

  it.each(['stop', 'resetTiming'] as const)(
    'discards unused growth and partial birth time after %s',
    (boundary) => {
      const { engine, scheduler, particles } = createEngineHarness(ESparkleTier.high, () => 0)
      engine.start()
      scheduler.step(0)
      engine.setParticleTarget(15)
      scheduler.step(50)
      scheduler.step(100)
      scheduler.step(150)
      engine[boundary]()
      engine.start()
      for (let timestamp = 1_000; timestamp <= 1_500; timestamp += 50) scheduler.step(timestamp)
      expect(particles).toHaveLength(10)
      engine.setParticleTarget(11)
      scheduler.step(1_550)
      expect(particles).toHaveLength(10)
      scheduler.step(1_600)
      scheduler.step(1_650)
      scheduler.step(1_700)
      expect(particles).toHaveLength(11)
    },
  )

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1])('rejects invalid target %s', (target) => {
    const { engine, particles, scheduler } = createEngineHarness(ESparkleTier.high, () => 0)
    engine.start()
    engine.setParticleTarget(target)
    for (let timestamp = 0; timestamp <= 500; timestamp += 50) scheduler.step(timestamp)
    expect(particles).toHaveLength(10)
  })

  it.each(['left', 'right', 'bottom', 'top'] as const)(
    'retires snow only beyond its padded, boosted support at the %s edge',
    (edge) => {
      const { engine, scheduler, particles } = createEngineHarness(
        ESparkleTier.high,
        () => 0,
        SNOW_FIELD_CONFIG,
      )
      const particle = particles[0]
      Object.assign(particle, {
        velocityX: 0,
        velocityY: 0,
        lateralVelocity: 0,
        swayAmplitude: 0,
        windFactor: 0,
        size: SNOW_FIELD_CONFIG.maxSize,
        depth: 1,
        rotation: Math.PI / 4,
      })
      const margin = readSparkleParticleMargin(particle, SNOW_FIELD_CONFIG, 1.5)
      const coordinate = edge === 'left' || edge === 'right' ? 'x' : 'y'
      const limit = edge === 'right' ? 600 : edge === 'bottom' ? 400 : 0
      const direction = edge === 'left' || edge === 'top' ? -1 : 1
      particle[coordinate] = limit + direction * (margin - 1)
      const before = { ...particle }
      engine.start()
      engine.setParticleTarget(9)
      expect(particles[0]).toEqual(before)
      scheduler.step(0)
      expect(particles).toHaveLength(10)
      expect(particles[0]).toBe(particle)
      particle[coordinate] += direction * 2
      scheduler.step(50)
      expect(particles).toHaveLength(9)
      expect(particles).not.toContain(particle)
      const retained = particles[0]
      Object.assign(retained, { x: 900, y: 100, velocityX: 0, windFactor: 0, swayAmplitude: 0 })
      scheduler.step(100)
      expect(particles).toHaveLength(9)
      expect(retained.x).toBeLessThan(600)
    },
  )

  it('preserves entering flakes above the field and retires at ordinary fall speed', () => {
    const { engine, scheduler, particles } = createEngineHarness(
      ESparkleTier.low,
      () => 0,
      SNOW_FIELD_CONFIG,
    )
    const particle = particles[0]
    Object.assign(particle, {
      x: 100,
      y: -300,
      velocityX: 0,
      velocityY: 0.1,
      speedScale: 1,
      isFallingIn: true,
    })
    engine.start()
    engine.setParticleTarget(0)
    scheduler.step(0)
    scheduler.step(50)
    expect(particles).toContain(particle)
    expect(particle.y).toBeCloseTo(-295)
  })

  it('keeps a lower retirement target through a timing reset and never grows an exiting layer', () => {
    const { engine, scheduler, particles } = createEngineHarness(ESparkleTier.high, () => 0)
    engine.start()
    engine.setParticleTarget(9)
    engine.resetTiming()
    Object.assign(particles[0], { y: 2_000, isFallingIn: false })
    scheduler.step(0)
    expect(particles).toHaveLength(9)
    engine.setParticleTarget(15)
    engine.beginExit()
    for (let timestamp = 50; timestamp <= 500; timestamp += 50) scheduler.step(timestamp)
    expect(particles).toHaveLength(9)
  })

  it('keeps unmanaged sparkle population and its established wrapping behavior', () => {
    const { engine, scheduler, particles } = createEngineHarness(ESparkleTier.high, () => 0)
    const particle = particles[0]
    particle.y = 2_000
    engine.start()
    for (let timestamp = 0; timestamp <= 500; timestamp += 50) scheduler.step(timestamp)
    expect(particles).toHaveLength(10)
    expect(particles[0]).toBe(particle)
    expect(particle.y).toBeLessThan(400)
  })

  it('paints a frame once started', () => {
    const { scheduler, painter, engine } = createEngineHarness()

    engine.start()
    scheduler.step(0)
    scheduler.step(16)

    expect(painter.clearCount).toBeGreaterThan(0)
    expect(painter.drawCount).toBeGreaterThan(0)
  })

  it('moves particles between frames', () => {
    const { scheduler, particles, engine } = createEngineHarness()
    const before = particles[0].x

    engine.start()
    scheduler.step(0)
    scheduler.step(500)

    expect(particles[0].x).not.toBe(before)
  })

  it('reports itself as running only between start and stop', () => {
    const { engine } = createEngineHarness()

    expect(engine.isRunning).toBe(false)
    engine.start()
    expect(engine.isRunning).toBe(true)
    engine.stop()
    expect(engine.isRunning).toBe(false)
  })

  it('ignores a repeated start rather than scheduling two loops', () => {
    const { scheduler, engine } = createEngineHarness()

    engine.start()
    engine.start()
    engine.start()

    expect(scheduler.pendingCount).toBe(1)
  })

  it('schedules nothing further once stopped', () => {
    const { scheduler, engine } = createEngineHarness()

    engine.start()
    scheduler.step(0)
    engine.stop()

    expect(scheduler.pendingCount).toBe(0)
  })

  it('tolerates a stop before it ever started', () => {
    const { engine } = createEngineHarness()

    expect(() => engine.stop()).not.toThrow()
    expect(engine.isRunning).toBe(false)
  })

  it('paints a single frame on demand without starting the loop', () => {
    const { scheduler, painter, engine } = createEngineHarness()

    engine.renderOnce()

    expect(painter.clearCount).toBe(1)
    expect(scheduler.pendingCount).toBe(0)
    expect(engine.isRunning).toBe(false)
  })

  it('reports a tier change once the field spends consistently slow frames on its own work', () => {
    const now = createSteppingNow(SPARKLE_GOVERNOR_THRESHOLDS.degradedFrameMs + 2)
    const { scheduler, engine, onTierChange } = createEngineHarness(ESparkleTier.high, now)

    engine.start()

    let timestamp = 0

    for (let frame = 0; frame <= SPARKLE_GOVERNOR_THRESHOLDS.windowSize + 1; frame += 1) {
      scheduler.step(timestamp)
      timestamp += 1_000 / 60
    }

    expect(onTierChange).toHaveBeenCalledWith(ESparkleTier.medium)
  })

  it('discards paused periods instead of treating them as poor active cadence', () => {
    const now = createSteppingNow(1)
    const { scheduler, engine, onTierChange } = createEngineHarness(ESparkleTier.high, now)

    engine.start()

    let timestamp = 0

    for (let frame = 0; frame <= SPARKLE_GOVERNOR_THRESHOLDS.windowSize + 1; frame += 1) {
      scheduler.step(timestamp)
      engine.stop()
      engine.start()
      timestamp += 5_000
    }

    expect(onTierChange).not.toHaveBeenCalled()
  })

  it.each([60, 75, 90, 120, 144])(
    'caps rich drawing at 60 FPS on a %i Hz display without false overload',
    (refreshRate) => {
      const { scheduler, painter, engine, onTierChange, onPerformance } = createEngineHarness(
        ESparkleTier.high,
        () => 0,
      )
      engine.start()
      for (let frame = 0; frame <= refreshRate * 2; frame += 1)
        scheduler.step((frame * 1_000) / refreshRate)
      expect(painter.clearCount).toBeGreaterThanOrEqual(120)
      expect(painter.clearCount).toBeLessThanOrEqual(121)
      expect(onTierChange).not.toHaveBeenCalled()
      expect(onPerformance).toHaveBeenCalledTimes(2)
      expect(onPerformance.mock.calls[0][0]).toEqual({
        tier: ESparkleTier.high,
        frameMs: expect.closeTo(1_000 / 60),
        workMs: 0,
      })
    },
  )

  it('keeps elapsed-time drift at 30 FPS without catch-up bursts after a long gap', () => {
    const { scheduler, painter, particles, engine, onTierChange } = createEngineHarness(
      ESparkleTier.low,
      () => 0,
    )
    const particle = particles[0]
    particle.x = 100
    particle.y = 100
    particle.velocityX = 0
    particle.velocityY = 0.01
    particle.speedScale = 1
    engine.start()
    for (let frame = 0; frame <= 120; frame += 1) scheduler.step((frame * 1_000) / 120)
    expect(painter.clearCount).toBe(31)
    expect(particle.y).toBeCloseTo(110)
    expect(onTierChange).not.toHaveBeenCalled()
    scheduler.step(10_000)
    const afterGap = painter.clearCount
    scheduler.step(10_001)
    expect(painter.clearCount).toBe(afterGap)
    expect(scheduler.pendingCount).toBe(1)
  })

  it('degrades sustained delivery gaps even when measured CPU work is zero', () => {
    const { scheduler, engine, onTierChange } = createEngineHarness(ESparkleTier.high, () => 0)
    engine.start()
    for (let frame = 0; frame <= 60; frame += 1) scheduler.step(frame * 40)
    expect(onTierChange).toHaveBeenCalledWith(ESparkleTier.medium)
  })

  it('accepts a replacement atlas after a tier change', () => {
    const { scheduler, painter, engine } = createEngineHarness()

    engine.setAtlas({ frames: [], bucketSizes: [], paddingFactor: 1.5 })
    engine.start()
    scheduler.step(0)
    scheduler.step(16)

    expect(painter.drawCount).toBe(0)
    expect(painter.clearCount).toBeGreaterThan(0)
  })

  it('does not stack a second loop when its tier-change handler restarts it mid-frame', () => {
    const scheduler = createManualScheduler()
    const painter = createCountingContext()

    let engine: ISparkleEngine<string> | null = null

    const created = createSparkleEngine<string>({
      context: painter.context,
      atlas: createTestAtlas(),
      particles: createSparkleParticles(600, 400, 4, SPARKLE_FIELD_CONFIG),
      view: { width: 600, height: 400, devicePixelRatio: 1 },
      config: SPARKLE_FIELD_CONFIG,
      governor: createSparkleGovernorState(ESparkleTier.high),
      thresholds: SPARKLE_GOVERNOR_THRESHOLDS,
      requestFrame: scheduler.requestFrame,
      cancelFrame: scheduler.cancelFrame,
      onTierChange: () => {
        engine?.stop()
        engine?.start()
      },
      now: createSteppingNow(SPARKLE_GOVERNOR_THRESHOLDS.degradedFrameMs + 2),
    })

    engine = created
    created.start()

    let timestamp = 0

    for (let frame = 0; frame <= SPARKLE_GOVERNOR_THRESHOLDS.windowSize + 1; frame += 1) {
      scheduler.step(timestamp)
      timestamp += 16
    }

    expect(scheduler.pendingCount).toBe(1)
  })

  it('lets go of the pointer when it is cleared', () => {
    const { scheduler, engine } = createEngineHarness()

    engine.start()
    engine.setPointerTarget({ x: 100, y: 100 })
    scheduler.step(0)
    scheduler.step(16)
    engine.setPointerTarget(null)

    for (let frame = 0; frame < 120; frame += 1) {
      scheduler.step(32 + frame * 16)
    }

    expect(() => engine.stop()).not.toThrow()
  })

  it('advances a shared wind once per frame, displacing particles beyond their own drift', () => {
    const windConfig: ISparkleFieldConfig = {
      ...SNOW_FIELD_CONFIG,
      maxWindSpeed: 0.05,
      minWindRetargetMs: 100_000,
      maxWindRetargetMs: 100_000,
    }
    const noWindConfig: ISparkleFieldConfig = { ...windConfig, maxWindSpeed: 0 }

    const buildHarness = (config: ISparkleFieldConfig) => {
      const scheduler = createManualScheduler()
      const particles = createSparkleParticles(600, 400, 5, config, createSequenceRandom([0.3]))
      const engine = createSparkleEngine({
        context: createCountingContext().context,
        atlas: createTestAtlas(),
        particles,
        view: { width: 600, height: 400, devicePixelRatio: 1 },
        config,
        governor: createSparkleGovernorState(ESparkleTier.high),
        thresholds: SPARKLE_GOVERNOR_THRESHOLDS,
        requestFrame: scheduler.requestFrame,
        cancelFrame: scheduler.cancelFrame,
        onTierChange: () => {},
        random: createSequenceRandom([0.3]),
      })

      return { scheduler, particles, engine }
    }

    const withWind = buildHarness(windConfig)
    const withoutWind = buildHarness(noWindConfig)

    withWind.engine.start()
    withoutWind.engine.start()

    for (let frame = 0; frame <= 40; frame += 1) {
      const timestamp = frame * 500

      withWind.scheduler.step(timestamp)
      withoutWind.scheduler.step(timestamp)
    }

    expect(Math.abs(withWind.particles[0].x - withoutWind.particles[0].x)).toBeGreaterThan(1)
  })
})

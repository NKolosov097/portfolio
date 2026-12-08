import { describe, expect, it } from 'vitest'

import { createSantaQuality } from './santaQuality'

/** Feed one complete measurement window without depending on wall clocks or browser callbacks. */
function createSamples(quality: ReturnType<typeof createSantaQuality>) {
  let timestamp = 0
  return {
    /** Advance continuous rendered timestamps until one two-second window has been collected. */
    window(frameCost: number, frameGap = quality.frameInterval): number {
      const count = Math.max(30, Math.ceil(2_000 / frameGap) + 2)
      let changes = 0
      for (let index = 0; index < count; index += 1) {
        timestamp += frameGap
        if (quality.sample(timestamp, frameCost, frameGap)) changes += 1
      }
      return changes
    },
  }
}

describe('Santa quality governor', () => {
  it('uses all three resolution tiers before reducing cadence and clamps to device DPR', () => {
    const quality = createSantaQuality()
    const samples = createSamples(quality)
    expect(quality.frameInterval).toBeCloseTo(1_000 / 60)
    expect(quality.pixelRatio(601, 3)).toBe(1.5)
    expect(quality.pixelRatio(600, 3)).toBe(1)
    expect(quality.pixelRatio(1_440, 0.5)).toBe(0.5)
    expect(quality.pixelRatio(390, 0.25)).toBe(0.25)
    expect(samples.window(13)).toBe(1)
    expect(quality.pixelRatio(601, 3)).toBe(1)
    expect(quality.pixelRatio(600, 3)).toBe(0.75)
    expect(quality.frameInterval).toBeCloseTo(1_000 / 60)
    expect(samples.window(13)).toBe(1)
    expect(quality.pixelRatio(601, 3)).toBe(0.75)
    expect(quality.pixelRatio(600, 3)).toBe(0.75)
    expect(quality.frameInterval).toBeCloseTo(1_000 / 30)
    expect(samples.window(13)).toBe(0)
    for (const deviceRatio of [NaN, Infinity, 0, -1]) {
      expect(quality.pixelRatio(1_440, deviceRatio)).toBe(0.75)
    }
    expect(quality.pixelRatio(390, 0.5)).toBe(0.5)
  })

  it('degrades for sustained gaps and recovers one tier after four healthy windows', () => {
    const quality = createSantaQuality()
    const samples = createSamples(quality)
    expect(samples.window(1, 25)).toBe(1)
    expect(samples.window(1, 25)).toBe(1)
    for (let window = 0; window < 3; window += 1) {
      expect(samples.window(8)).toBe(0)
    }
    expect(quality.frameInterval).toBeCloseTo(1_000 / 30)
    expect(samples.window(8)).toBe(1)
    expect(quality.frameInterval).toBeCloseTo(1_000 / 60)
    expect(quality.pixelRatio(1_440, 3)).toBe(1)
    for (let window = 0; window < 3; window += 1) {
      expect(samples.window(8)).toBe(0)
    }
    expect(samples.window(8)).toBe(1)
    expect(quality.pixelRatio(1_440, 3)).toBe(1.5)
    expect(samples.window(8)).toBe(0)
  })

  it('resets the healthy streak for intermediate CPU or gap windows', () => {
    const quality = createSantaQuality()
    const samples = createSamples(quality)
    samples.window(13)
    for (const [frameCost, frameGap] of [
      [9, 1_000 / 60],
      [1, 20],
    ]) {
      expect(samples.window(1)).toBe(0)
      expect(samples.window(1)).toBe(0)
      expect(samples.window(1)).toBe(0)
      expect(samples.window(frameCost, frameGap)).toBe(0)
    }
    for (let window = 0; window < 3; window += 1) {
      expect(samples.window(1)).toBe(0)
    }
    expect(samples.window(1)).toBe(1)
  })

  it('requires two seconds for overload and thirty samples for healthy recovery', () => {
    const quality = createSantaQuality()
    for (let index = 0; index < 20; index += 1) {
      expect(quality.sample(index * 100, 13, 100)).toBe(false)
    }
    expect(quality.sample(2_000, 13, 100)).toBe(true)
    quality.reset()
    for (let index = 0; index < 120; index += 1) {
      expect(quality.sample(3_000 + index * 10, 13, 10)).toBe(false)
    }
    expect(quality.pixelRatio(1_440, 3)).toBe(1)
    expect(quality.sample(4_200, 13, 10)).toBe(false)
  })

  it('clears measurement history and recovery streak without restoring the selected tier', () => {
    const quality = createSantaQuality()
    const samples = createSamples(quality)
    samples.window(13)
    samples.window(1)
    samples.window(1)
    samples.window(1)
    quality.reset()
    expect(quality.pixelRatio(1_440, 3)).toBe(1)
    for (let window = 0; window < 3; window += 1) {
      expect(samples.window(1)).toBe(0)
    }
    expect(samples.window(1)).toBe(1)
  })

  it('requires consecutive overload windows, resets transient evidence and retains the retirement decision', () => {
    const quality = createSantaQuality()
    const samples = createSamples(quality)
    samples.window(13)
    expect(quality.shouldRetire).toBe(false)
    quality.reset()
    samples.window(13)
    expect(quality.shouldRetire).toBe(false)
    samples.window(9)
    samples.window(13)
    expect(quality.shouldRetire).toBe(false)
    samples.window(13)
    expect(quality.shouldRetire).toBe(true)
    quality.reset()
    for (let window = 0; window < 5; window += 1) samples.window(1)
    expect(quality.shouldRetire).toBe(true)
  })

  it('holds the cheapest tier after minimization without grading intentional 30 FPS as overload', () => {
    const quality = createSantaQuality()
    const samples = createSamples(quality)
    quality.minimize()
    quality.minimize()
    expect(quality.frameInterval).toBeCloseTo(1_000 / 30)
    expect(quality.pixelRatio(1_440, 3)).toBe(0.75)
    for (let window = 0; window < 8; window += 1) samples.window(1)
    expect(quality.shouldRetire).toBe(false)
    expect(quality.frameInterval).toBeCloseTo(1_000 / 30)
    expect(quality.pixelRatio(390, 2)).toBe(0.75)
  })

  it('ignores invalid samples without contaminating a valid window', () => {
    const quality = createSantaQuality()
    for (let index = 0; index < 20; index += 1) {
      expect(quality.sample(index * 100, 13, 100)).toBe(false)
    }
    for (const [timestamp, frameCost, frameGap] of [
      [NaN, 13, 100],
      [Infinity, 13, 100],
      [2_000, NaN, 100],
      [2_000, Infinity, 100],
      [2_000, -1, 100],
      [2_000, 13, NaN],
      [2_000, 13, Infinity],
      [2_000, 13, 0],
      [2_000, 13, -1],
    ]) {
      expect(quality.sample(timestamp, frameCost, frameGap)).toBe(false)
    }
    expect(quality.sample(2_000, 13, 100)).toBe(true)
  })

  it('resets reversed clocks while retaining sustained severe active gaps as overload', () => {
    const quality = createSantaQuality()
    for (let index = 0; index < 7; index += 1) quality.sample(index * 300, 1, 300)
    expect(quality.shouldRetire).toBe(false)
    quality.sample(-1, 1, 300)
    for (let index = 0; index < 8; index += 1) quality.sample(index * 300, 1, 300)
    expect(quality.shouldRetire).toBe(false)
    for (let index = 8; index < 16; index += 1) quality.sample(index * 300, 1, 300)
    expect(quality.shouldRetire).toBe(true)
  })

  it('does not retire from a single delayed frame followed by healthy active windows', () => {
    const quality = createSantaQuality()
    quality.sample(0, 1, 16)
    quality.sample(5_000, 1, 5_000)
    expect(quality.shouldRetire).toBe(false)
    for (let index = 1; index <= 400; index += 1)
      quality.sample(5_000 + index * (1_000 / 60), 1, 1_000 / 60)
    expect(quality.shouldRetire).toBe(false)
  })
})

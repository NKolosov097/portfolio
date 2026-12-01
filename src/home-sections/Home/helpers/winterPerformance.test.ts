import { describe, expect, it, vi } from 'vitest'

import { createWinterPerformanceGate } from './winterPerformance'

import { ESparkleTier, ISparklePerformanceSample } from '@/home-sections/Home/types/home.type'

const HEALTHY: ISparklePerformanceSample = {
  tier: ESparkleTier.high,
  frameMs: 1_000 / 60,
  workMs: 0,
}

/** Completes one main-thread measurement window with deterministic display gaps. */
const feedMain = (
  gate: ReturnType<typeof createWinterPerformanceGate>,
  start = 0,
  gap = 1_000 / 60,
): number => {
  let timestamp = start
  gate.recordMainFrame(timestamp)
  for (let frame = 0; frame < Math.ceil(1_001 / gap); frame += 1) {
    timestamp += gap
    gate.recordMainFrame(timestamp)
  }
  return timestamp
}

describe('winter performance admission', () => {
  it('requires two independent healthy snow reports and main windows, accepting zero work', () => {
    const gate = createWinterPerformanceGate()
    const listener = vi.fn()
    const unsubscribe = gate.subscribe(listener)
    gate.reportSnow(HEALTHY)
    gate.reportSnow(HEALTHY)
    expect(gate.status).toBe('pending')
    const timestamp = feedMain(gate)
    expect(gate.status).toBe('pending')
    feedMain(gate, timestamp)
    expect(gate.status).toBe('allowed')
    gate.reportSnow(HEALTHY)
    expect(listener).toHaveBeenCalledOnce()
    unsubscribe()
    gate.resetSamples()
    expect(gate.status).toBe('pending')
    expect(listener).toHaveBeenCalledOnce()
  })

  it.each([ESparkleTier.low, ESparkleTier.static])(
    'blocks %s immediately and cannot reset a denial',
    (tier) => {
      const gate = createWinterPerformanceGate()
      gate.reportSnow({ ...HEALTHY, tier })
      gate.resetSamples()
      gate.reportSnow(HEALTHY)
      expect(gate.status).toBe('blocked')
      expect(createWinterPerformanceGate().status).toBe('pending')
    },
  )

  it('requires consecutive overload reports and resets their streak on intermediate evidence', () => {
    const gate = createWinterPerformanceGate()
    const bad = { ...HEALTHY, workMs: 9 }
    gate.reportSnow(bad)
    gate.reportSnow({ ...HEALTHY, workMs: 6 })
    gate.reportSnow(bad)
    expect(gate.status).toBe('pending')
    gate.reportSnow(bad)
    expect(gate.status).toBe('blocked')
  })

  it('rejects invalid snow evidence without poisoning healthy admission', () => {
    const gate = createWinterPerformanceGate()
    for (const value of [Number.NaN, Infinity, -1]) {
      gate.reportSnow({ ...HEALTHY, frameMs: value })
      gate.reportSnow({ ...HEALTHY, workMs: value })
    }
    feedMain(gate, feedMain(gate))
    expect(gate.status).toBe('pending')
    gate.reportSnow(HEALTHY)
    gate.reportSnow(HEALTHY)
    expect(gate.status).toBe('allowed')
  })

  it('rejects invalid/reversed timestamps and tolerates a single slow frame', () => {
    const gate = createWinterPerformanceGate()
    gate.reportSnow(HEALTHY)
    gate.reportSnow(HEALTHY)
    gate.recordMainFrame(0)
    gate.recordMainFrame(100)
    for (const timestamp of [Number.NaN, Infinity, -1, 50, 100]) gate.recordMainFrame(timestamp)
    feedMain(gate, feedMain(gate, 100))
    expect(gate.status).toBe('allowed')
  })

  it('blocks two sustained bad main windows while a fresh gate tolerates one', () => {
    const gate = createWinterPerformanceGate()
    const timestamp = feedMain(gate, 0, 50)
    expect(gate.status).toBe('pending')
    feedMain(gate, timestamp, 50)
    expect(gate.status).toBe('blocked')
  })

  it('requires current evidence after a resize or pause', () => {
    const gate = createWinterPerformanceGate()
    gate.reportSnow(HEALTHY)
    gate.reportSnow(HEALTHY)
    feedMain(gate, feedMain(gate))
    expect(gate.status).toBe('allowed')
    gate.resetSamples()
    feedMain(gate, feedMain(gate, 100_000))
    expect(gate.status).toBe('pending')
  })

  it('blocks active snow silence only after the first report and clears freshness on inactivity', () => {
    const gate = createWinterPerformanceGate()
    let timestamp = 0
    for (let frame = 0; frame < 300; frame += 1) gate.recordMainFrame((timestamp += 16))
    expect(gate.status).toBe('pending')
    gate.reportSnow(HEALTHY)
    for (let frame = 0; frame < 188; frame += 1) gate.recordMainFrame((timestamp += 16))
    expect(gate.status).toBe('blocked')
    const fresh = createWinterPerformanceGate()
    fresh.reportSnow(HEALTHY)
    fresh.resetSamples()
    feedMain(fresh, 100_000)
    expect(fresh.status).toBe('pending')
  })
})

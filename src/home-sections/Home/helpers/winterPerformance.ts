import { ESparkleTier, ISparklePerformanceSample } from '@/home-sections/Home/types/home.type'

export type WinterPerformanceStatus = 'pending' | 'allowed' | 'blocked'

/** Shares bounded, visit-local evidence without scheduling or retaining DOM resources. */
export const createWinterPerformanceGate = () => {
  const listeners = new Set<VoidFunction>()
  let status: WinterPerformanceStatus = 'pending'
  let snowHealthy = 0
  let snowBad = 0
  let mainHealthy = 0
  let mainBad = 0
  let lastFrame: number | null = null
  let windowStart: number | null = null
  let lastSnow: number | null = null
  let hasSnowReport = false
  let gaps = 0
  let slowGaps = 0
  let badGaps = 0

  /** Notifies subscribers only when admission actually changes. */
  const setStatus = (next: WinterPerformanceStatus): void => {
    if (status === 'blocked' || status === next) return
    status = next
    for (const listener of listeners) listener()
  }

  /** Requires both kinds of current evidence before admitting Santa. */
  const reconcile = (): void =>
    setStatus(snowHealthy >= 2 && mainHealthy >= 2 ? 'allowed' : 'pending')

  /** A denial remains in force until this page lifetime ends. */
  const block: VoidFunction = () => setStatus('blocked')

  return {
    get status(): WinterPerformanceStatus {
      return status
    },
    /** Releases only the supplied subscription, including during synchronous notification. */
    subscribe: (listener: VoidFunction): VoidFunction => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    /** Grades completed snow windows and rejects untrusted numeric evidence. */
    reportSnow: (sample: ISparklePerformanceSample): void => {
      if (
        status === 'blocked' ||
        ![ESparkleTier.high, ESparkleTier.medium, ESparkleTier.low, ESparkleTier.static].includes(
          sample.tier,
        ) ||
        !Number.isFinite(sample.frameMs) ||
        sample.frameMs < 0 ||
        !Number.isFinite(sample.workMs) ||
        sample.workMs < 0
      )
        return
      hasSnowReport = true
      lastSnow = lastFrame
      if (sample.tier === ESparkleTier.low || sample.tier === ESparkleTier.static) {
        block()
        return
      }
      const healthy = sample.frameMs <= 22 && sample.workMs <= 4
      const bad = sample.frameMs > 28 || sample.workMs > 8
      snowHealthy = healthy ? Math.min(2, snowHealthy + 1) : 0
      snowBad = bad ? snowBad + 1 : 0
      if (snowBad >= 2) block()
      else reconcile()
    },
    /** Counts active RAF gaps without retaining per-frame arrays. */
    recordMainFrame: (timestamp: number): void => {
      if (
        status === 'blocked' ||
        !Number.isFinite(timestamp) ||
        timestamp < 0 ||
        (lastFrame !== null && timestamp <= lastFrame)
      )
        return
      if (lastFrame === null) {
        lastFrame = timestamp
        windowStart = timestamp
        if (hasSnowReport) lastSnow = timestamp
        return
      }
      const gap = timestamp - lastFrame
      lastFrame = timestamp
      if (hasSnowReport && lastSnow !== null && timestamp - lastSnow > 3_000) {
        block()
        return
      }
      gaps += 1
      if (gap > 22) slowGaps += 1
      if (gap > 28) badGaps += 1
      if (windowStart === null || timestamp - windowStart < 1_000) return
      const healthy = gaps >= 30 && slowGaps / gaps <= 0.1
      const bad = badGaps / gaps > 0.1
      mainHealthy = healthy ? Math.min(2, mainHealthy + 1) : 0
      mainBad = bad ? mainBad + 1 : 0
      windowStart = timestamp
      gaps = slowGaps = badGaps = 0
      if (mainBad >= 2) block()
      else reconcile()
    },
    /** Inactivity and resizing require fresh evidence without undoing a denial. */
    resetSamples: (): void => {
      snowHealthy = snowBad = mainHealthy = mainBad = 0
      lastFrame = windowStart = lastSnow = null
      hasSnowReport = false
      gaps = slowGaps = badGaps = 0
      setStatus('pending')
    },
    block,
  }
}

/** Page-lifetime admission; intentionally never persisted across reloads. */
export const winterPerformance = createWinterPerformanceGate()

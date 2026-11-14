import {
  SPARKLE_LOW_TIER_CORES,
  SPARKLE_LOW_TIER_MEMORY_GB,
  SPARKLE_MEDIUM_TIER_CORES,
  SPARKLE_MEDIUM_TIER_DPR,
  SPARKLE_MEDIUM_TIER_MEMORY_GB,
  SPARKLE_TIERS,
} from '@/constants/home.constants'
import {
  ESparkleTier,
  ISparkleDeviceSignals,
  ISparkleGovernorState,
  ISparkleGovernorThresholds,
  ISparklePerformanceSample,
} from '@/home-sections/Home/types/home.type'

/** Tier reached when the current one proves too expensive; the still frame has nowhere further to fall. */
const CHEAPER_TIER: Partial<Record<ESparkleTier, ESparkleTier>> = {
  [ESparkleTier.high]: ESparkleTier.medium,
  [ESparkleTier.medium]: ESparkleTier.low,
}

/** Tier reached when headroom is proven; the richest tier has nowhere further to climb. */
const RICHER_TIER: Partial<Record<ESparkleTier, ESparkleTier>> = {
  [ESparkleTier.low]: ESparkleTier.medium,
  [ESparkleTier.medium]: ESparkleTier.high,
}

/** Percentile of the sampled window, used instead of a mean so a few stalls are not averaged away. */
const readPercentile = (values: number[], ratio: number): number => {
  const sorted = [...values].sort((first, second) => first - second)
  const index = Math.min(sorted.length - 1, Math.floor(ratio * sorted.length))

  return sorted[index]
}

/** Commits a tier change and restarts the settling counter, so a new tier must prove itself before it can climb. */
const applyTier = (state: ISparkleGovernorState, tier: ESparkleTier): ESparkleTier => {
  state.tier = tier
  state.framesSinceChange = 0

  return tier
}

/**
 * Picks the starting tier from whatever the device reveals; a withheld signal is skipped rather than
 * read as a low value.
 */
export const resolveInitialSparkleTier = (signals: ISparkleDeviceSignals): ESparkleTier => {
  const { hardwareConcurrency, deviceMemory, devicePixelRatio, isCoarsePointer } = signals

  if (
    (hardwareConcurrency !== undefined && hardwareConcurrency <= SPARKLE_LOW_TIER_CORES) ||
    (deviceMemory !== undefined && deviceMemory <= SPARKLE_LOW_TIER_MEMORY_GB)
  ) {
    return ESparkleTier.low
  }

  if (
    (hardwareConcurrency !== undefined && hardwareConcurrency <= SPARKLE_MEDIUM_TIER_CORES) ||
    (deviceMemory !== undefined && deviceMemory <= SPARKLE_MEDIUM_TIER_MEMORY_GB) ||
    isCoarsePointer ||
    devicePixelRatio > SPARKLE_MEDIUM_TIER_DPR
  ) {
    return ESparkleTier.medium
  }

  return ESparkleTier.high
}

/** Starts a governor on a seeded tier with an empty sampling window. */
export const createSparkleGovernorState = (tier: ESparkleTier): ISparkleGovernorState => ({
  tier,
  frameDurations: [],
  frameGaps: [],
  framesSinceChange: 0,
})

/** Discards evidence collected before a resize, pause or cadence change. */
export const resetSparkleGovernor = (state: ISparkleGovernorState): void => {
  state.frameDurations.length = 0
  state.frameGaps.length = 0
  state.framesSinceChange = 0
}

/**
 * Grades one frame and returns a new tier on the frame a change is warranted. Windows are
 * non-overlapping, so no decision is ever taken on samples from a superseded regime.
 */
export const recordSparkleFrame = (
  state: ISparkleGovernorState,
  durationMs: number,
  thresholds: ISparkleGovernorThresholds,
  gapMs: number = 1_000 / SPARKLE_TIERS[state.tier].maxFramesPerSecond,
  onPerformance?: (sample: ISparklePerformanceSample) => void,
): ESparkleTier | null => {
  if (state.tier === ESparkleTier.static) {
    return null
  }

  if (!Number.isFinite(durationMs) || durationMs < 0 || !Number.isFinite(gapMs) || gapMs <= 0) {
    return null
  }

  state.frameDurations.push(durationMs)
  state.frameGaps.push(gapMs)
  state.framesSinceChange += 1

  if (state.frameDurations.length < thresholds.windowSize) {
    return null
  }

  const worstTypicalFrame = readPercentile(state.frameDurations, 0.9)
  const meanGap = state.frameGaps.reduce((total, gap) => total + gap, 0) / state.frameGaps.length
  const interval = 1_000 / SPARKLE_TIERS[state.tier].maxFramesPerSecond

  onPerformance?.({ tier: state.tier, frameMs: meanGap, workMs: worstTypicalFrame })

  state.frameDurations.length = 0
  state.frameGaps.length = 0

  if (
    state.tier === ESparkleTier.low &&
    (worstTypicalFrame > thresholds.criticalFrameMs || meanGap > interval * 1.35)
  ) {
    return applyTier(state, ESparkleTier.static)
  }

  if (worstTypicalFrame > thresholds.degradedFrameMs || meanGap > interval * 1.35) {
    const cheaper = CHEAPER_TIER[state.tier]

    return cheaper ? applyTier(state, cheaper) : null
  }

  if (
    worstTypicalFrame < thresholds.healthyFrameMs &&
    meanGap <= interval * 1.15 &&
    state.framesSinceChange >= thresholds.upgradeAfterFrames
  ) {
    const richer = RICHER_TIER[state.tier]

    if (richer) {
      return applyTier(state, richer)
    }
  }

  return null
}

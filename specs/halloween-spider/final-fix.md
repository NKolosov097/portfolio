# Raster-size-dependent empty canvas

## Reproduced failure

Independent Chromium diagnosis used the actual loaded Inter font and current component mask helpers at explicit computed font sizes. At 48px, outbound planning produced 24 transactions ending at `(43.459,25.063)`, beyond the required second-letter x=38. Inbound planning produced zero transactions. `buildScene` therefore returned null at the empty-inbound guard, leaving an empty canvas. At 49.92px the same code completed 26 outbound and 26 inbound transactions. This explains why a 390px browser with a scrollbar/computed 48px heading failed while a headless 49.92px heading passed.

The 1e6 sector mismatch penalty makes target selection choose distant pixels on K instead of closer pixels on o. Raster rounding changes the selected pixel and leaves no feasible corrective/return step. Separately, at 40.96px the 0.03em swing lift prevented the return completing: three inbound transactions stopped 24.98px from home.

## Minimal correction

1. Remove the sector mismatch penalty and its unused sign calculations/constant. Rank reachable solid targets by squared distance to the nominal foot position. The nominal position already expresses the leg's natural side and fore/aft preference; do not give a distant pixel absolute precedence because it falls inside a quadrant.
2. Set `createWalkConfig().liftPx` to `0.01 * emPx`.
3. Use that same `config.liftPx` in the renderer and hidden-silhouette geometry. Remove the separate `SWING_LIFT_EM = 0.03` renderer constant, otherwise the animation draws a different foot arc from the one validated by the planner.
4. Add actual-mask regression cases at 48px and 40.96px: build the guide, outbound sequence and seeded inbound sequence; assert second-letter reach, return within the existing home tolerance, and valid contacts across playback. Keep the existing reach checks and empty-scene guards.

The combined correction was tested in memory against the actual font masks at 39.04, 40.96, 48, 49.92, 56, 64 and 80px. All completed the round trip with zero home distance. Removing only the sector penalty fixed 48px but did not fix 40.96px; the shared lower lift is required as well. No application source was modified by this diagnostic.

## Reproduction artifacts

`test-results/spider-diagnose.cjs` loads the current geometry and mask helpers, transpiles them for an isolated browser evaluation and accepts optional sector penalty, lift ratio and comma-separated font sizes. Example: `node test-results/spider-diagnose.cjs 0 0.01 48,40.96`. Omitting overrides runs the unmodified source behavior.

`test-results/spider-diag-48.json` and `test-results/spider-diag-40.96.json` include `maskRows`: actual first-two-character solid-mask rows represented by 0/1 strings. They also contain measured bounds and guide coordinates for extraction into compact regression fixtures. These scratch files are not intended as production assets.

This checks route feasibility and physical contact invariants. Final native-size visual verification remains necessary; it does not establish that delayed mask activation looks like a gradual edge crossing.

## Final concealment: supported outer-edge excursion

Replace the arbitrary fold-progress masking threshold with two short, already-supported routes. After returning from o to K, move just outside K's left edge while still in front, then activate glyph masking and crawl back into K. The body crosses the actual opaque stroke gradually. Fold remaining legs only after the return behind K; keep masking active throughout folding and the final resting frame.

### Cached scene construction

1. While scanning the first glyph's existing advance region, also cache `firstInkLeft`, the minimum x of any solid pixel there. Let `home = guide[0]` and `edge = { x: firstInkLeft - 0.07*emPx - 0.5, y: home.y }`.
2. Increase the shared mask padding constant from 2 to 16 CSS pixels. The existing mask size, draw origin, bounds scan and text-offset code all use that constant, so they move together without changing heading geometry. This transparent margin prevents clipping the body when it moves left of the text. It is sufficient for the current maximum 96px heading; no new coordinate system or canvas is needed.
3. Build `edgeApproachTransactions` from `[lastInbound.endPose, edge]`, seeded from the last inbound transaction. Build `retreatTransactions` from `[lastApproach.endPose, home]`, seeded from the last approach transaction. A seed contains that transaction's `endPose`, `contactsAfter`, and the opposite group from the one it just moved: `isGroupAActive = !legs[last.activeLegIndices[0]].isGroupA`. This derives continuity directly even when corrective transactions occur; do not restart contacts or infer the group from one subsequence's length alone.
4. Require both extensions to be nonempty and to reach their target within the same small waypoint tolerance. Keep all existing transaction reach/contact validation. Store their transaction arrays alongside outbound/inbound in scene data. No new route search is needed.

### Playback

Add `edgeApproach` and `retreat` phases and corresponding playback states. The flow becomes outbound -> paused -> inbound -> edgeApproach -> retreat -> hiding (fold) -> hidden. Advancing the two additional arrays uses the existing `advanceGait` call and requested-input units. Render each phase's own frame; hiding/hidden retain the completed retreat frame. Preserve the outbound-end frame during the existing turnaround pause.

Apply destination-out glyph masking only in retreat, hiding and hidden. Switching to retreat happens at the completed outer-edge frame; no body pixel overlaps a glyph there, so enabling masking cannot remove any body pixels. The next frames carry the body behind the actual stem. Delete the fold-progress condition that previously enabled masking halfway through a stationary body. Keep opacity unchanged. Existing coverage/fold completion may stop the final fold, but must never activate masking or teleport the pose.

### Measured feasibility and checks

The extension was evaluated using the actual loaded font masks at 39.04, 40.96, 48, 49.92, 56, 64 and 80px, first with the old padding and then with padding16. All seven cases completed exactly seven approach and seven retreat transactions, reaching both edge and home with zero positional error. Each transaction passed the existing eleven-sample contact/IK validation. Reproduction: `test-results/spider-hide-diagnose.cjs`; results: `test-results/spider-hide-diag-<size>.json`. No application source was changed by these checks.

The renderer's body is contained in a radius of 0.065em around its center: abdomen offset0.02em plus radius0.045em dominates the smaller thorax. Therefore at the chosen edge its rightmost body pixel remains at least `0.005em + 0.5px` left of the first glyph's minimum ink x, independent of orientation. Check body-only raster overlap is zero when masking switches. Check successive retreat frames show increasing body coverage by the glyph, and that the padded canvas contains the body at the outer-edge frame. Verify transaction boundary pose/contact equality and native-size desktop/mobile concealment. Feet already touching the letter can be partly occluded at the depth transition; the body must not pop away.

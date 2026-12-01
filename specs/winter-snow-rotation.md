# Continuous snow orientation

## Specification

Changing adaptive quality must not make a visible snowflake snap to another orientation or flatten instantaneously. All animated tiers must retain continuous spin and tumble. Entering the terminal static tier must preserve the last orientation without starting another animation loop. Existing worker execution, frame-rate and population budgets, offscreen retirement, and pointer transparency must remain intact.

## Diagnosis

The simplified renderer discards `tiltAxis` and foreshortening and draws only `rotation`. For example, a particle with rotation 0, tilt axis PI/2 and foreshortening 0.25 changes its transform from `[0, 1, -0.25, 0]` to `[1, 0, 0, 1]` without elapsed time. The simplified update also stops advancing both tilt phases. This creates an orientation jump when entering or leaving the low tier, despite preserving the particle object and its stored angles.

## Implementation plan

1. Reuse the existing full orientation transform in `sparkleRenderer.ts` on every tier. Delete the simplified rotation-only drawing branch. Keep the simplified pointer-influence bypass.
2. In `sparkleField.ts`, advance `tiltPhase` and `tiltAxis` alongside spin on every animated update. Keep simplified sway, speed-retarget and lateral-motion work unchanged. No new transition state, timer, allocation, API or dependency is needed.
3. Add deterministic renderer regression coverage for identical orientation before/after the simplified flag changes, using nonzero axis, spin and foreshortening. Confirm simplified pointer influence remains disabled. Add field coverage for continuous angular advancement through normal/simplified/normal updates.
4. Extend the existing controller recording harness to capture the four orientation coefficients. Drive real adaptive medium-to-low and low-to-static changes and compare the last frame before the tier callback with its synchronous repaint. Verify the static controller stays stopped. Keep pointer inactive and DPR 1 to isolate orientation.
5. Work in the existing isolated checkout after snapshotting and verifying scoped bytes against the current project. Only the two production helpers, their tests, controller tests, and this document are authorized. If an unexpected dependency requires more scope, return the evidence before expanding it.
6. Run related Home/constants tests, strict TypeScript, required lint and scoped formatting. Review changes against this specification, then copy only verified files back with baseline hash guards. Preserve unrelated changes; do not commit, deploy or alter user-owned build output/servers.

## Tasks

- [x] Snapshot the six scoped files and verify the isolated checkout against the source baseline.
- [x] Remove the simplified orientation branch and keep both tumble phases advancing.
- [x] Add deterministic renderer and field checks; extend controller frame recording and adaptive transition coverage.
- [x] Run the related tests, strict TypeScript, required lint and scoped formatter.
- [x] Review the scoped diff and prepare hash-guarded copyback for final review.

## Validation scope

Deterministic canvas-transform recording directly reproduces the reported discontinuity and verifies the adaptive call chain. A full production rebuild, Santa browser suite and physical-device performance study are outside this small mathematical rendering correction. Retaining orientation adds the existing tilt trigonometry to the low tier; its frame cap, population target, reduced resolution, disabled glow and disabled pointer influence remain in place.

## Results

The original implementation fails three deterministic checks: renderer orientation equality, tumble phase advancement during simplified updates, and the real adaptive medium-to-low synchronous repaint. Those checks pass with the correction. The existing low-to-static composition check now records all four orientation coefficients and confirms that the final repaint preserves them and stays stopped.

- Related Home/constants tests: 339 of 340 passed in the combined run; an unrelated Santa mesh-budget test exceeded its default five-second timeout while the other checks ran. Its isolated rerun passed all six tests in that file.
- Strict TypeScript (`tsc --noEmit --incremental false`), full Stylelint without fixes, and scoped Prettier checks passed.
- Full ESLint passed with two existing hook-dependency warnings in `MobileAside.tsx`. The first sandboxed attempt failed on an import-resolver directory permission; the read-only retry completed successfully.
- Repository Markdown formatting reports four existing files: `lantern-light.md`, `natural-refinement.md`, `magic-trail-plan.md`, and `santa-performance-design.md`. They remain outside this correction.
- The six-file diff matches this plan. Copyback is prepared with baseline and candidate SHA-256 checks; unrelated changes are preserved.

# Smooth sparkle population reductions

## Specification

In the original appearance, lowering the particle budget must fade surplus visible sparkles before removing them. A quality or viewport change must not immediately truncate the displayed population. Reversing a reduction must not restore partly faded particles at full brightness in one frame. Pauses must preserve fade progress without a catch-up jump on resume. Snow must retain its existing offscreen retirement and gradual birth behavior.

The terminal static tier must preserve the current composition and stop immediately, including unfinished entry or retirement fades. It must not reposition particles or force their opacity to one. This deliberately keeps a temporarily over-budget still frame rather than spending more frames on a device that cannot animate. Initial static fields must remain visible, and reduced-motion/unsupported-worker paths must not gain a new loop.

## Diagnosis

`sparkleController` passes the smaller desired count directly to `refitSparkleParticles` for non-snow fields. That helper immediately truncates the array. Snow already retains its live population and delegates retirement to the engine. Additionally, non-snow adaptive static transitions rewrite entry alpha, entry flags and vertical coordinates, changing the composition without elapsed time.

## Implementation plan

1. Add `SPARKLE_POPULATION_FADE_MS = 400` to the existing Home constants. Add a required `populationAlpha` scalar to `ISparkleParticle`, initialized to 1 by the existing factory. Multiply it into renderer alpha independently of entry alpha, twinkle and resting opacity. No separate particle collection or per-frame allocation is needed.
2. Extend the existing engine `setParticleTarget` with an optional retirement mode (`'offscreen' | 'fade'`, default `'offscreen'`). Retain the current unmanaged behavior until that method is called. Keep default snow callers and their birth/reset semantics unchanged.
3. In fade mode, retain the first target-count particles and fade the surplus tail by `delta / SPARKLE_POPULATION_FADE_MS`, clamped to zero. Use the existing clamped active frame delta. Compact the existing array in place only once the fade weight is zero. Continue ordinary particle movement and wrapping. Keep entry alpha and its delay unchanged while a particle retires, so its entrance cannot brighten it during retirement.
4. When a partly faded particle returns inside the desired count, increase its population alpha gradually toward 1 at the same rate. Preserve fade weights across timing resets, pause/resume and repeated target requests. Existing whole-layer exit behavior remains; pending population fades may finish during that exit. Restrict staggered offscreen births and offscreen-margin retirement to the existing offscreen mode.
5. For non-snow controller refits, use `max(current length, desired count)` instead of truncating, preserving existing growth behavior. After engine creation and every tier/viewport refit, set the desired count with fade mode. Snow keeps its current refit count and default target mode. Do not change raw `refitSparkleParticles` semantics or unrelated callers.
6. Remove the non-snow entry/position rewrite on adaptive static transitions. Stop and repaint the retained composition as already done for snow; no fade-only loop or new timer. Initial static seeding remains unchanged.
7. Add deterministic tests for renderer fade multiplication, no synchronous deletion, intermediate alpha and eventual removal, zero/negative-invalid targets, target recovery, entry-fade preservation, repeated requests, pause/resume without catch-up, ordinary wrapping, and no snow regression. Extend controller recording tests for actual adaptive reductions and viewport shrink without immediate disappearance, plus non-snow static composition preservation/stopped loop.
8. Scope: Home constants; Home types; sparkle field factory, renderer, engine and controller; renderer, engine and controller tests; this document. Use the existing isolated checkout, snapshot these exact current project files in a fresh task directory, and guard delivery against their original hashes. Return concrete evidence before expanding scope.
9. Run related Home/constants tests, strict TypeScript, required lint without mutating unrelated styles, and scoped formatting. Run CPU-heavy tests separately from full lint to avoid the prior unrelated mesh timeout. Review against this plan and deliver exact checked bytes without commits, deployment, dependencies, browser/build or user-server changes.

## Tasks

- [x] Snapshot the ten scoped files and verify the isolated checkout against the current source baseline.
- [x] Add independent population fade weights and optional engine retirement mode; preserve snow behavior.
- [x] Retain non-snow populations during refits and freeze the current composition on static transitions.
- [x] Add deterministic renderer, engine and controller coverage for fade lifecycle and static preservation.
- [x] Run related tests separately from full lint, strict TypeScript, Stylelint and scoped formatting.
- [x] Review the scoped diff and prepare exact candidates with hash-guarded delivery.

## Limits

Population limits are soft during the 400 ms fade and for a frozen composition. The fade uses the existing worker loop and frame cap; it adds no main-thread animation work or input listeners. Physical-device performance and catastrophic worker-replacement behavior are outside this focused correction.

## Results

The correction retains the existing unmanaged and offscreen retirement paths; fade retirement uses the existing clamped animation delta and in-place compaction. Deterministic tests cover independent alpha multiplication, delayed removal, zero and invalid targets, recovery, repeated requests, timing boundaries, unchanged entry fades during retirement, ordinary wrapping, whole-layer exit, adaptive reductions, viewport shrink and frozen static compositions for both presets.

- Related Home/constants tests passed: 27 files, 355 tests. They ran separately from full lint.
- Strict TypeScript (`tsc --noEmit --incremental false`), full Stylelint without fixes and scoped Prettier checks passed.
- Full ESLint passed with two existing hook-dependency warnings in `MobileAside.tsx`. Read-only parent-directory access was needed by the existing import resolver.
- Repository Markdown formatting reports four existing files: `lantern-light.md`, `natural-refinement.md`, `magic-trail-plan.md` and `santa-performance-design.md`. They remain outside this correction.
- The ten-file diff matches this plan. Delivery is prepared with baseline and candidate SHA-256 guards, preserving unrelated changes and the preceding snow-orientation correction.

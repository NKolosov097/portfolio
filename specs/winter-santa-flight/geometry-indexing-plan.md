# Santa geometry storage implementation plan

**Goal:** Reduce redundant rigid vertex storage while preserving the accepted scene.

**Spec:** [Geometry storage specification](geometry-indexing-spec.md).

**Architecture:** Preserve existing source indices through the current rigid-material batching path. Clone every source geometry, supply sequential indices only for an unindexed source, apply the unchanged local transform, and merge through the installed Three.js utility. No new welding algorithm or abstraction is needed.

**Tech stack:** Existing TypeScript, Three.js, Vitest and Playwright dependencies.

## Constraints and decisions

- Apply the repository's SDD process; an artificial failing-test phase is unnecessary.
- Edit only `santaModel.ts`, its existing test file, and the geometry-indexing specification/plan/tasks/validation documents.
- Keep `mergeRigidParts` grouping, exclusions, cache, local transforms and disposal unchanged.
- Replace the `toNonIndexed()` branch with a clone. If the clone has no index, set a sequential index of its position attribute count before the existing `applyMatrix4` call. The source geometry must not be modified.
- Do not use `mergeVertices`: tolerance-based merging can alter seams and is unnecessary to retain existing sharing.
- No commit, push or deployment is required. Deliver reviewed scoped changes into the user's original working copy without overwriting unrelated work.

## Task 1: Preserve indices and prove storage equivalence

1. Record the baseline expanded triangle attributes and buffer totals from the current real GLB fixtures before editing product code. For every unique merged `*-surface-*` geometry, expand the index if present and hash the ordered Float32 position, normal and UV bytes with stable mesh/attribute naming. Retain the baseline digest for a regression test.
2. Make the specified minimal change in `src/home-sections/Home/components/SantaFlight/santaModel.ts` at the existing rigid batching loop.
3. Add a focused test in `santaModel.test.ts` that verifies the baseline expanded-attribute digest, unchanged triangle count, indexed merged surfaces, and combined merged vertex/index storage below half the baseline. Use a small documented test helper and Node's standard crypto library; no new dependency or test file. Use real shipped fixtures and dispose the team.
4. Run all Santa tests, focused ESLint/Prettier and strict TypeScript. Measure actual merged and total geometry buffer sizes with the same diagnostic method as the baseline.
5. Stop and return any specification gap to the controller instead of expanding the implementation.

## Task 2: Integration and visual verification

1. Review the scoped diff against the specification, especially source ownership, mixed indexed/unindexed inputs, attribute precision, seams and unchanged draw topology.
2. Compare baseline and candidate Model, Distant and Near renders at 1440x900 and 390x844 in isolated test servers/copies. Use fixed preview poses and the same browser/GPU backend. Inspect the rendered model and compare scene pixels or isolated canvas pixels where possible.
3. Run required repository checks using check-only equivalents for commands that otherwise auto-fix unrelated styles. Report preexisting generated-artifact or unrelated failures accurately.
4. Apply only reviewed task files to the original working copy after checking that their original content has not changed. Confirm the final file hashes match the verified candidate.
5. Record delivered byte savings, verification commands/results and limits in `geometry-indexing-validation.md`, and mark the task ledger complete.

## Review focus

- Unindexed ExtrudeGeometry parts receive identity indices without triangle reordering.
- Indexed parts retain all seam/hard-normal vertex distinctions.
- A shared source geometry is cloned rather than mutated.
- No removed temporary geometry or cached shared result is disposed early.
- Resource and animation tests continue exercising the actual model after the storage change.

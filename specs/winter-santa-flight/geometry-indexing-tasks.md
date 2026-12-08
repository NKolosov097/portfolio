# Geometry storage task ledger

Plan: [Geometry indexing plan](geometry-indexing-plan.md).

## Task 1: Preserve indices and prove storage equivalence

- [x] Read the approved specification, plan, source, callers and real fixture helpers.
- [x] Capture the unchanged baseline digest and actual buffer totals before product edits.
- [x] Preserve clone indices and add identity indices only to unindexed clones.
- [x] Add the real-fixture expanded-attribute and storage regression check.
- [x] Run focused model and Santa tests, strict TypeScript, scoped ESLint and Prettier.
- [x] Record actual candidate buffer and triangle totals.

## Task 2: Integration and visual verification

- [x] Review source ownership, index topology, transforms, cache and disposal.
- [x] Compare Model, Distant and Near views at desktop and mobile sizes.
- [x] Complete repository checks and record preexisting failures.
- [x] Apply only reviewed files to the original working copy and verify hashes.
- [x] Complete the validation report.

## Baseline evidence

The untouched real fixtures produced 14 merged geometries, 68,532 vertex records,
22,844 unique merged triangles and 2,193,024 merged buffer bytes. The 54 rendered
meshes draw 170,075 triangles. All 36 unique mesh geometries occupy 4,820,700 bytes.

The SHA-256 digest of sorted surface names and ordered expanded Float32 position,
normal and UV bytes is
`130c191f4dde4545decfab9f01ef2b2e24a8ff724ce42aee37fdcf692efc7395`.

SDD follows the approved specification and plan; no artificial failing-test phase
or additional algorithm is required. Task 2 depends on the verified Task 1 source.

## Completion evidence

Task 1 is complete: the real-fixture digest is unchanged, merged storage is 782,600
bytes (64.31% below baseline), the focused model suite passed 22 tests and the Santa
suite passed 117 tests across 12 files. Strict types, scoped lint and formatting passed.

Task 2 is complete: independent review found no issues, all six renderer comparisons
were pixel-identical, and only six reviewed files were copied after baseline checks.
Final original-working-copy types, scoped lint/formatting, repository ESLint and
check-only stylelint passed. The broad Markdown check reported 11 preexisting
formatting failures, recorded in [the validation report](geometry-indexing-validation.md).
All delivered file hashes match the verified candidate. No source scope or algorithm
was expanded, and no commit or push was made.

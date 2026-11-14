# Geometry storage validation

## Delivered behavior

Rigid batching now clones each source geometry with its authored indices and adds
identity indices only when the clone is unindexed. Grouping, exclusions, local
transforms, materials, geometry sharing, animation, caches and disposal are unchanged.
The source ownership and mixed indexed/unindexed paths were reviewed without findings.
No welding helper, dependency, animation scheduling change or matrix-pass change was added.

## Measurements

Both runs loaded the real shipped deer and Santa GLB fixtures. Each unique mesh
geometry and attribute backing view was counted once, including morphs and indices.
Point and texture storage is outside these mesh geometry totals.

| Metric                                           |  Baseline | Delivered |
| ------------------------------------------------ | --------: | --------: |
| Unique merged surfaces                           |        14 |        14 |
| Merged vertex records                            |    68,532 |    20,173 |
| Merged vertex bytes                              | 2,193,024 |   645,536 |
| Merged index bytes                               |         0 |   137,064 |
| Merged vertex and index bytes                    | 2,193,024 |   782,600 |
| Unique merged triangles                          |    22,844 |    22,844 |
| Total unique mesh geometries                     |        36 |        36 |
| Total unique mesh vertex records                 |   120,454 |    72,095 |
| Total unique mesh vertex bytes                   | 4,364,112 | 2,816,624 |
| Total unique mesh index bytes                    |   456,588 |   593,652 |
| Total unique mesh geometry bytes                 | 4,820,700 | 3,410,276 |
| Rendered meshes                                  |        54 |        54 |
| Drawn mesh triangles, including shared instances |   170,075 |   170,075 |

Merged storage fell by **1,410,424 bytes (64.31%)**, exceeding the 50% requirement.
Total unique mesh geometry storage fell by **29.26%**. The earlier 726,536-byte
full-tuple welding estimate was not implemented or claimed as the delivered result.

The baseline and delivered SHA-256 digest is
`130c191f4dde4545decfab9f01ef2b2e24a8ff724ce42aee37fdcf692efc7395`.
The digest sorts unique merged surfaces by stable mesh name, prefixes names and
attribute names/sizes with NUL delimiters, and hashes Float32 position, normal and
UV bytes expanded in ordered triangle draw order. The regression test checks this
exact digest, indexed surfaces, triangle/mesh counts and the storage threshold.

## Automated checks

The isolated candidate passed:

- `node node_modules/vitest/vitest.mjs run src/home-sections/Home/components/SantaFlight/santaModel.test.ts --reporter=dot`: 1 file, 22 tests.
- `node node_modules/vitest/vitest.mjs run src/home-sections/Home/components/SantaFlight --reporter=dot`: 12 files, 117 tests.
- `node node_modules/typescript/bin/tsc --pretty false --noEmit --incremental false`: passed.
- `node node_modules/eslint/bin/eslint.js src/home-sections/Home/components/SantaFlight/santaModel.ts src/home-sections/Home/components/SantaFlight/santaModel.test.ts`: passed.
- Scoped `node node_modules/prettier/bin/prettier.cjs --check` on the two source files and geometry specification, plan and ledger: passed.
- `git diff --check`: passed.

After delivery, the original working copy passed the same strict TypeScript and
scoped ESLint commands. Scoped Prettier passed for both source files and all four
geometry-indexing documents. Additional repository checks were:

- `node node_modules/eslint/bin/eslint.js . --ext ts --ext tsx --ext js --ignore-pattern '.playwright-mcp/**'`: exit 0, no errors; two preexisting hook dependency warnings in `MobileAside.tsx` at lines 29 and 51, plus an outdated Browserslist data notice. Only the preexisting generated Playwright directory was additionally excluded.
- `node node_modules/stylelint/bin/stylelint.mjs 'src/**/*.css'`: exit 0; check only, without fixes.
- `node node_modules/prettier/bin/prettier.cjs --check '**/*.md' --ignore-path .gitignore`: exit 1 on 11 preexisting files: seven generated Markdown files under `.playwright-mcp`, `specs/halloween-theme/lantern-light.md`, `specs/halloween-theme/natural-refinement.md`, `specs/winter-santa-flight/magic-trail-plan.md` and `specs/winter-santa-flight/santa-performance-design.md`. These unrelated files were left unchanged.

Direct installed CLI entry points were used to avoid package-manager automatic
dependency installation in the shared dependency junction. No dependency was added,
installed or deleted. Verification logs and measurement reports were retained
outside the repository.

## Renderer comparison

Baseline and delivered renders used the actual renderer and shipped assets with
Chromium 151.0.7922.34 and the same ANGLE Vulkan SwiftShader backend. Model
(seconds -1), Distant (6) and Near (18) views were compared at 1440x900 and 390x844.
All six comparisons had **zero differing pixels**, zero differing channels and
zero maximum channel delta. Each capture contained visible rendered scene pixels.
The mobile browser had devicePixelRatio 2; the existing fixed-preview policy capped
the drawing buffer at 390x844.

These isolated scene comparisons do not measure production hardware FPS, GPU time,
full-page integration or texture upload timing. No FPS improvement is claimed.
A production build and full-site E2E rerun were omitted because renderer wiring did
not change and the six real-renderer comparisons and Santa suite cover this scope.

## Delivery

Before copying, `git diff --exit-code HEAD --` for the two original Santa files
confirmed that both index and working-copy content still matched the baseline.
Only the two reviewed source/test files and the four geometry-indexing documents
were delivered. All six delivered files match the verified candidate byte for byte.
Unrelated changes and the running server were preserved. No commit or push was made.

Final source SHA-256 values:

- `santaModel.ts`: `8eded20d5690435279230f182dd901ec1dac4b67c6cf9b733b87461aa234d3d5`.
- `santaModel.test.ts`: `7d848138db9a978494aca0f5f64d53cea1a056fd3e1e40e588053b8f66e1c805`.

The source/test diff is 70 added lines and one removed line across two files.
All scoped acceptance requirements are satisfied; the unrelated Markdown formatting
failure and existing repository warnings remain recorded above.

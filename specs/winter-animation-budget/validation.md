# Winter animation budget validation

## Scope

Animated snow and Santa now require a working transferable-canvas worker. Snow has bounded 60/30 FPS tiers and a visible static fallback. Production Santa waits for healthy snow and main-thread delivery, then retires an overloaded flight only after the existing pass has carried its whole team and trail offscreen. The indexed geometry, routes, speed and assets are preserved.

Validation uses the isolated candidate and a separate production copy in an isolated temporary verification directory. It does not use or replace the original build output or server. Original source hashes are recorded in `original-source-manifest.json`; delivery completion and final hashes are recorded in the task ledger and `delivery-receipt.json`.

## Automated checks

- Baseline: 20 files and 237 tests passed before implementation.
- Integrated candidate: 27 files and 310 tests passed using `node node_modules/vitest/vitest.mjs run src/home-sections/Home src/constants --reporter=dot`.
- Scoped ESLint and repository ESLint passed. The repository command excludes only existing generated `.playwright-mcp/**` artifacts in addition to configured ignores.
- Check-only stylelint passed for `src/**/*.css`.
- Scoped Prettier passed after the final protocol union formatting correction. The current specification, plan and task ledger also pass.
- Repository Markdown formatting reports four preexisting failures: `specs/halloween-theme/lantern-light.md`, `specs/halloween-theme/natural-refinement.md`, `specs/winter-santa-flight/magic-trail-plan.md` and `specs/winter-santa-flight/santa-performance-design.md`. They were preserved.
- Strict TypeScript passed with `node node_modules/typescript/bin/tsc --noEmit --incremental false --pretty false` in the final TEMP production copy, including the existing scripts referenced by integration tests.
- The final source snapshot built successfully with `node node_modules/next/dist/bin/next build --webpack`, exit 0. Webpack avoids external dependency-junction restrictions without changing Next configuration. The build took 42.4 seconds. An existing `react-i18next` initialization warning during static generation did not prevent the successful build.

Exact commands, exit codes and logs are retained in `checks-report.json`, `production-build-result.json`, `strict-types.log` and the corresponding named logs in the TEMP validation directory. The first shell build wrapper mishandled stderr warnings; a Node wrapper captured the actual build result. The first standalone type check lacked an existing scripts directory in the TEMP copy; completing that copy resolved the missing-module error without product changes.

## Whole-team and trail exit evidence

A CPU diagnostic uses the real shipped GLB geometry, exact timed formation sampling and renderer scale at 11.99999 and 22.99999 seconds. It projects every visible posed mesh vertex and all 192 drawn trail particles, including shader point-size clamps. All projected values are finite.

| Viewport    | Distant combined maximum X | Near combined minimum X |
| ----------- | -------------------------: | ----------------------: |
| 1440 x 900  |                  -1.104648 |                1.285182 |
| 390 x 844   |                  -1.180752 |                1.367735 |
| 844 x 390   |                  -1.093547 |                1.269940 |
| 320 x 568   |                  -1.166770 |                1.355621 |
| 2560 x 1080 |                  -1.091623 |                1.265480 |

The distant exit requires maximum X below -1; the near exit requires minimum X above 1. Every case has zero intersecting trail sprite supports and zero particle centers inside the clip volume. Detailed per-vertex bounds and per-particle evidence are in `phase-end-projection.json`. No route or timing change was needed. The final endpoint regression also passed its five viewport cases with both normal DPR 1/1.5 and the retirement DPR 0.75; its scoped lint and formatting passed. This was a test-only refinement after the integrated suite, so no production rebuild was needed.

## Browser and interaction checks

The isolated production browser run passed all 28 tests in 3.6 minutes with one Chromium worker: desktop 1440 x 900 at DPR 1 and mobile 390 x 844 at DPR 2. It exercised real worker rendering, Santa preview controls, reduced motion, transferred-canvas ownership, unsupported workers, worker construction failure, static snow visibility and shell access. Saved desktop/mobile preview and interaction images were inspected. Reports and screenshots are in `playwright-report.json`, `playwright-run.log`, `playwright-results/` and `interaction-*.png` in the TEMP directory.

The separate interaction probe ran after build, tests and static checks stopped, using Chromium 151.0.7922.34 with ANGLE SwiftShader. A controlled-capability case supplied hardware hints 8/8 through browser initialization only, without a product switch or admission bypass. It warmed startup for eight seconds and the 4x CPU slowdown for another second before collecting measurements. The report records snow backend/tier/running state and Santa status around every input.

| Profile and measured state              | Main RAF gap p90 | Largest RAF gap | Event Timing input-delay p90 |
| --------------------------------------- | ---------------: | --------------: | ---------------------------: |
| Desktop; snow already adapted to static |         183.3 ms |        583.4 ms |                      94.8 ms |
| Mobile; low-tier animated worker snow   |          50.0 ms |        183.3 ms |                      64.2 ms |

All functional outcomes passed: wheel down/up on desktop, native touch drags in both directions on mobile, clicking Portfolio, activating Home with the legacy tab widget's supported Space key, and clicking/Enter-activating the appearance switch. Desktop had already reached static snow before measurement, so these desktop latency numbers are not presented as animated-snow latency. A separate short unthrottled desktop check verified wheel scrolling and Space activation while actual worker snow remained animated (high, then medium tier). Santa was unavailable and no model requests occurred in either measured production case; actual Santa worker rendering was established by the preview suite. Retirement timing and long-gap behavior are covered by deterministic tests and real-geometry exit checks rather than forcing production admission in this slow browser.

Both worker-absence and worker-constructor-failure cases passed on desktop/mobile: static main-thread canvases were visible with 10,284 to 11,692 nontransparent pixels, `data-running=false`, no Santa GLB requests and no page errors. Detailed input outcomes, effect-state snapshots and raw Event Timing entries are in `interaction-report.json`. Event Timing omits events below its reporting threshold; it does not establish zero delay for unreported events. Main RAF measures callback delivery, not GPU presentation. The substantial measured gaps, including desktop gaps after snow had become static, do not support a universal no-lag claim or attribution to one decoration.

A second controlled run retained the winter appearance, hints, warmup, CPU slowdown and six inputs while TEMP initialization CSS hid only the decorative snow and Santa surfaces. Both surfaces had computed `display: none`, snow had `data-running=false`, Santa was unavailable and model requests remained zero. All six inputs passed on each viewport.

| Hidden surfaces comparison | Main RAF gap p90 | Largest RAF gap | Event Timing input-delay p90 |
| -------------------------- | ---------------: | --------------: | ---------------------------: |
| Desktop                    |         183.2 ms |        766.7 ms |                      44.2 ms |
| Mobile                     |          83.3 ms |        333.4 ms |                      38.3 ms |

The original report is preserved; the separate comparison is `interaction-hidden-report.json`. Large RAF stalls persist with both surfaces hidden. Input-delay p90 was lower in this comparison, while mobile frame gaps and the largest desktop frame gap were higher. A single noisy software-GPU run per condition cannot establish attribution or a strict speedup. These results establish functional outcomes and adaptive denial/fallback behavior, not uniformly smooth input on every system. No further profiling or unrelated changes were made. All validation browsers and the owned port 4338 server were closed.

## Limitations and delivery

CPU projection replaces image decoding with placeholder textures and does not measure GPU rendering. Browser verification uses Chromium with a software GPU. Controlled CPU slowdown and observed input outcomes cannot guarantee immunity to operating-system, browser or graphics-driver stalls. No physical-device or universal FPS/input-latency claim is made.

The final source manifest includes the last test-only DPR 0.75 endpoint refinement and formatting-only protocol update after the production build; neither changes production semantics. Delivery completion and final hashes are recorded in the task ledger and `delivery-receipt.json`. No commit, push or deployment is requested.

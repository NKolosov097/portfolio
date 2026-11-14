# Gradual snow population validation

The isolated candidate preserves visible snow during population reductions, staggers offscreen births after healthy windows, and freezes the existing composition in adaptive static mode. Cadence, resolution, worker-only animation and Santa policy are unchanged.

## Checks

- Focused population checks: 113 tests passed across four files.
- Integrated Home/constants checks: 27 files and 336 tests passed with `node node_modules/vitest/vitest.mjs run src/home-sections/Home src/constants --reporter=dot`.
- Strict TypeScript and scoped ESLint/Prettier passed, including the accepted browser-test correction's scoped lint/format checks.
- The separate production copy built successfully with `node node_modules/next/dist/bin/next build --webpack`, exit 0, in 175.4 seconds. The existing `react-i18next` static-generation warning was nonfatal. Original build output and user-owned servers were untouched.
- Post-build changes were controller comments and test fixtures, followed by the accepted test-only ownership correction; production semantics did not change.

Evidence is retained in the temporary verification directory: `implementation-validation.json`, `integration-checks-report.json`, `strict-types.log`, build logs/results and source manifests.

## Browser results

The selected initial Chromium/ANGLE SwiftShader run passed 10 of 12 cases across desktop 1440 x 900, DPR 1 and mobile 390 x 844, DPR 2. It covered readiness, pointer access, worker ownership, transferred-canvas failure and unsupported-worker static fallback. Both initial failures were on desktop; original reports and traces are preserved.

The crossfade identity assertion assumed the outgoing original layer still existed. Its trace instead showed 6,525.454 ms between the winter click and return click, beyond the existing 4,400 ms cleanup interval; the return action waited 5,252.158 ms for stability. The corrected test records connectivity at actual return-click dispatch and checks identity only while the layer remains mounted, retaining all real transfer/error checks. No component policy changed.

The TEMP snow smoke incorrectly required every load to retain a worker. Its desktop load reached a ready, non-running main-thread static field. No exception was exposed; the cause of that particular fallback is not established. The corrected smoke accepts a ready worker or the valid ready/static/non-running fallback while checking pointer transparency, keyboard appearance control and page errors.

Only those two corrected cases were rerun on both profiles:

| Targeted rerun                  | Result | Duration |
| ------------------------------- | ------ | -------: |
| Desktop ownership               | Passed |   37.7 s |
| Desktop worker/static lifecycle | Passed |   29.6 s |
| Mobile ownership                | Passed |   21.9 s |
| Mobile worker/static lifecycle  | Passed |   20.6 s |

All four passed, exit 0, in 2.1 minutes. Desktop used static fallback; mobile retained animated low-tier worker snow. Separate rerun reports, lifecycle attachments and inspected screenshots are in `playwright-rerun-report.json` and `playwright-rerun-results/`.

Actual worker coverage is explicit: the initial mobile case passed, and one fresh desktop diagnostic observed ready after 24.9 ms, initialized 192.8 ms after init, generation-1 run/performance reports and an animated, running medium-tier worker at the eight-second snapshot. It recorded no worker/page/console errors and forwarded native arguments/messages unchanged with a 200-event cap. See `desktop-worker-diagnostic.json` and `ownership-timing-evidence.json`. This successful load does not establish the initial fallback's cause.

## Limits and delivery

Deterministic tests are authoritative for particle identity, staggered birth timing and fully offscreen retirement; the production smoke does not inspect every live particle. Software-GPU smoke checks do not establish physical-device behavior or an FPS/input-latency improvement. No full Santa browser suite, CPU profiling, new dependency or production test switch was added.

Original hashes are in `baseline-hashes.json`; final checked bytes are in the final verification manifest. The task ledger and delivery receipt record guarded delivery completion and final hashes.

# Tasks

## Descent timing adjustment

- [x] Specify unchanged 12s frequency/effect with full slip at every second lower-right stop.
- [x] Shift the four accessory tracks to -1.62s and match the correction-resumption guard.
- [x] Check descending body/hat samples, full slip at the bottom and neutral alternate passes.
- [x] Validate 36 focused scenarios across desktop/mobile Chromium, Firefox and WebKit, then four switch-resumption checks inside the earlier fall window; all passed.
- [x] Pass TypeScript, scoped ESLint/stylelint/Prettier and three tickle DOM tests; inspect descent/start/stop SVG captures. Production build was not run against the active development server.

## Completed baseline

- Shaded hat, synchronized crown clipping and red mitten/cuff are implemented.
- Previous build, type check, three tickle tests, scoped lint/format and winter suites on Chromium desktop/mobile, Firefox and WebKit passed.
- Previous pixel probes verified crown coverage. These results do not validate the new motion.
- Full lint previously encountered unrelated `.playwright-mcp/pr-build` scratch output; preserve it.

## Current artwork and motion refinement

- [x] Adapt selected reference №4 with rounded fabric, broad fold/crease, padded band and low screen-right pompom.
- [x] Tilt/drop hat toward screen-right and apply identical pivot/transforms to the crown clip.
- [x] Add downward hidden mitten rest, outward/upward wrist arc, synchronized contact/lift and downward withdrawal.
- [x] Add stationary behind-body reveal clipping and hidden reduced-motion pose.
- [x] Update phase seeking and geometry/visibility/contact/reduced-motion tests for all four tracks.
- [x] Run required checks and inspect native desktop/mobile poses plus the unfrozen loop.

## Reference selection (completed)

- [x] Present one contact sheet of six actual internet Santa-hat references.
- [x] User selected №4, “Округлая складка” by BabyCorn; artwork adaptation is authorized and included above.

## Previous shared-clock refinement (restart behavior superseded by theme transition)

- [x] Add winter-specific idle animation names with bob/breathe 3s, delay -1.5s and sway 6s, delay 0; preserve original idle behavior and existing SVG/WAAPI refs.
- [x] Phase all four 12s winter sequence tracks by delay -0.3s; ensure matching reduced-motion overrides and fresh cohorts on winter re-enable.
- [x] Make cycle-relative seeking delay-aware; verify actual right-side ascent/fall phase across four turns and after original->winter switching.
- [x] Apply confirmed test-only gate-boundary and CTM floating-point fixes, then rerun required checks and inspect synchronized natural motion.

## Previous validation

- Selected artwork and [reference board](reference-board.png) delivered.
- Production build and fresh type check passed; scoped ESLint, stylelint and Prettier passed.
- Three tickle DOM tests passed.
- Chromium's initial five scenarios and final four motion/clock/reduced-motion scenarios passed. All 27 mobile Chromium, Firefox and WebKit scenarios passed sequentially: 36 distinct browser scenarios verified.
- Initial WebKit snow failures under load did not recur in sequential runs.
- Live, unpaused first/second right-ascent screenshots confirmed no fall followed by a fall. Hidden mitten rest and the natural arc were visually inspected.
- Full lint was not rerun because of known unrelated `.playwright-mcp/pr-build` scratch errors; those files were preserved.

## Reversible appearance transition

- [x] Keep artwork mounted and preserve body idle objects, timing and fixed view-box pivots across appearance changes.
- [x] Own reversible accessory-only reach, common carry, crown clip, reveal and rear-occlusion tracks; capture interrupted corrections.
- [x] Keep the full stowed hat inside the filled body silhouette before fading, including the first frames of retrieval.
- [x] Settle initial/live reduced-motion endpoints and rejoin periodic correction at the continuing idle epoch.
- [x] Update active tests for persistent artwork, continuous idle, contact, rear containment, rapid reversal and live reduced motion.
- [x] Complete fresh type/lint/browser checks and native-size desktop/mobile visual review for this transition: all 36 focused browser scenarios and three tickle DOM tests passed; see [theme-transition.md](theme-transition.md) for validation limits.

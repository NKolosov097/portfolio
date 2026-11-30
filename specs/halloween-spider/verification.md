# Verification

## Web-supported walking follow-up

The latest requested behavior supersedes glyph-only footing: exact web junctions are now valid contacts in whitespace. A fixed 19-node, 30-thread web is anchored to the first two letters and persists through repeated encounters. Foot pressure, touchdown and release drive bounded local springs; drawn feet and thread endpoints share the same displaced coordinates. Glyph-only hiding remains unchanged.

Final verification passed 43 geometry/web tests and all 22 Chromium/mobile Chrome browser scenarios, including a 65-second simulated narrow-layout repeat regression. Actual-font diagnostics passed five encounters at 320/390/1440 and explicit 48px with zero unsupported contacts or worst-displacement IK failures; a further twenty encounters at 320px all completed. The final displacement limit is 0.012em, reserving the same amount of reach during planning.

Native desktop/mobile screenshots were inspected. Browser canvas-path capture confirmed local moving junctions and stationary attachment points. Production build, TypeScript, scoped ESLint and formatting checks passed. Safari, Firefox and physical-device performance were not checked for this change. No commit or deployment was performed.

## Convergence review

The final source matches the bounded surname encounter: one Halloween-only canvas follows cached actual-font glyph contacts, preserves planted feet during each supported transaction, pauses, returns with continuous pose/contact state, moves outside K and then crosses behind the actual glyph mask. The render endpoint is the planted foot; planning and rendering share the same swing lift. The body has zero glyph overlap when masking is enabled, avoiding the earlier stationary-body disappearance. Folding finishes behind the stroke; a few remaining tips outside the ink are permitted by the specification's partially hidden resting pose.

The integration preserves existing heading text children and sparkle. The canvas is absolute, aria-hidden and pointer-events:none. Initial CSS dimensions are zero until measured inline dimensions replace them, preventing the browser's intrinsic 300px canvas box from creating mobile overflow. Reduced motion renders a static supported pose. Visibility/intersection gates cancel procedural updates. Encounters now repeat after four seconds of visible hidden time, unfolding and emerging with continuous contacts. Font readiness, language dependency, element/heading resize and window resize rebuild geometry. Cleanup removes observers, listeners and the frame callback.

No further critical source blocker was identified in this review. No new dependencies, theme changes, commits or deployment were introduced.

## Completed checks

### Contact accuracy and repetition follow-up

- Final-source checks against independent screenshots of the actual DOM glyphs found zero planted-contact misses across five encounters and all six route arrays: 6480/6480 at 1440px, 6352/6352 at 390px, and 6128/6128 at 320px. Target selection now requires a one-pixel interior ink margin; raw glyph bounds and occlusion remain unchanged.
- All 39 geometry tests passed. The 18 existing spider browser scenarios passed in Chromium/mobile Chrome; both new repeat scenarios passed after correcting test readiness and avoiding the intentional 900ms turnaround pause when sampling movement.
- A real-time browser capture showed concealment around 10 seconds, a stable four-second hidden interval and renewed movement from roughly 14 seconds. Live reduced-motion toggling froze/resumed the canvas; scrolling the heading offscreen froze it.
- Production build, TypeScript, scoped ESLint and scoped Prettier passed. No source changes followed the successful build; only the browser test and this verification record changed.
- Final continuity review found no blocker. No Safari/Firefox or physical-device verification was performed for this follow-up.

### Earlier integration checks

- 36 focused geometry/unit tests passed, including solid/reachable contacts, fixed stance feet, gap traversal, seeded continuity, fractional playback input, actual-font roundtrip regressions and zero body overlap at the concealment switch.
- The final combined spider and appearance-switch run passed all 48 browser scenarios in Chromium and mobile Chrome. Spider coverage includes explicit 48px rendering, native desktop/mobile sizes, breakpoint rebuild, reduced motion, decorative accessibility and original/Halloween heading geometry.
- Actual-font diagnostic planning completed outbound/return and the additional outer-edge approach/retreat at 39.04, 40.96, 48, 49.92, 56, 64 and 80px. The edge and home endpoints were reached exactly; both extension legs took seven validated transactions at each size.
- Native desktop/mobile frames were inspected. The final approach shows gradual body occlusion by K; the final frame retains only small tips outside the letter ink, approximately 24 nontransparent pixels in the inspected capture.
- ESLint excluding the pre-existing `.playwright-mcp` scratch directory passed with two unrelated existing warnings. Full lint traverses that directory's existing generated/scratch files and is not clean; those unrelated files were not changed.
- The final production build, TypeScript check, all stylesheet checks and scoped Prettier checks passed. A subsequent CSS blank-line formatting correction has no behavior change.

## Resolved mobile regression

The appearance-switch suite exposed three mobile overflow assertions after the spider tests passed: document scroll widths of 384px at a 320px viewport and 395px at 390px, plus heading scrollWidth exceeding clientWidth. The source cause was the default unmeasured 300px canvas, not text or route geometry. `width: 0; height: 0` is now present in the canvas CSS and measured inline dimensions override it after initialization.

The production rebuild passed after this CSS correction. The combined 48-scenario browser rerun passed, including the formerly failing appearance-switch assertions. No requested verification remains pending. Broader cross-browser and physical-device performance were not established by the checks listed here.

# Seasonal button and shadow transitions

## Specification

- Extend the established 300ms ease-in-out appearance transition to all existing theme-dependent button surfaces, borders and shadows in both directions (original orange to winter blue and back).
- Cover Gravity buttons, native themed buttons and button-like CV/social links, including hovered states. Keep neutral and semantic colors unchanged.
- Preserve initial rendering, accessible focus visibility, press/hover geometry, ongoing pulse/spin animation identities and reduced-motion endpoints. Do not start DOOM, submit forms or change theme persistence.
- Stabilize browser sampling under concurrent WebKit workers by selecting a fresh native transition for the exact element, pseudo-element and property after the appearance toggle. Preserve computed visual assertions at native 0/150/300ms, hover, gradient/shadow interpolation, reduced motion and animation identity; do not change product code, configuration, retries or timeouts.

## Plan

- Extend the shared Gravity button `::before` transition with 300ms background-color, border-color and box-shadow tracks; retain root color and 100ms press transform handling. Extend matching reduced-motion rules with enough specificity to survive lazy Gravity styles.
- Extend native DownloadCv and DOOM retry lists with 300ms background/border color; add 300ms box-shadow on the DOOM screen and avatar shadow, and filter on the hero sparkle shadow. The appearance switch's changing border, shadow and thumb color use 300ms; its 150ms geometry remains intact.
- Native selected CombinationGrid buttons interpolate border and ring shadow over 300ms, retaining their existing background transition. ReadingProgressNav's themed button dots use 300ms ease-in-out without changing their transform track.
- Register one non-inheriting color property `--appearance-accent` with a transparent initial value. Set it locally from the existing brand token only on owners of gradients or animated colored shadows: DOOM play button, social-ring pseudo-elements and hovered AboutMe/Resume card hairlines. Transition that property for 300ms and use it inside their existing gradients and regular DOOM shadow rule. This lets gradient/animated colors interpolate without replacing ongoing animations. Keep unrelated gradient geometry and hover/pulse timing unchanged.
- Firefox/WebKit resolve colors inside glow keyframes independently of the color transition. Keep the glow color in the regular box-shadow rule and animate only two registered local length properties, `--doom-glow-blur` and `--doom-glow-spread`, in the existing `doom-play-glow` animation. Their defaults are 24px/-4px; keyframes retain 22px/-4px at 0/100% and 34px/2px at 50%. The hover rule sets length values to 32px/-2px, which the running animation continues to override and which preserve the existing reduced-motion hover appearance. This preserves the original pulse timing, shape and animation identity across browsers.
- On AboutMe/Resume hairline pseudo-elements, replace the legacy `background` transition with the registered color transition alone. Live WebKit measurements confirm that the background shorthand otherwise captures the endpoint gradient and overrides intermediate colors. The existing white/brand gradient structures do not interpolate through that shorthand; hover transforms, shadows and sheen remain intact.
- Add explicit reduced-motion handling for every new transition. No JavaScript, component, caller, fixture file, configuration, export or dependency changes.

Scope: globals; DownloadCv; DoomMachine; AsideAvatar; Sparkle; AppearanceToggle; CombinationGrid; ReadingProgressNav; aside; AboutMe and Resume CSS. Existing neutral box shadows and educational demo color examples need no recoloring.

### Browser sampler stabilization plan

- Finish stale native transitions and await their completion before reading the baseline. Hold the existing infinite animations at their sampled pose, then commit the prior computed style and record preexisting animation objects.
- After the toggle, wait for that switch element's `aria-checked` to equal the requested appearance state before flushing computed style. Use a synchronous fast path when already committed; otherwise observe only that attribute with a `MutationObserver`, disconnecting and resolving at the expected value. This follows the React commit without waiting for a frame or inferring readiness from a sampled color.
- Flush the requested computed style and select a newly created `CSSTransition` only when its effect targets the exact owner and requested pseudo-element and its property matches. Pause and seek to 0ms synchronously before awaiting readiness, then read actual computed output at 0/150/300ms.
- Keep compact selector, pseudo-element, property, direction and motion-mode context on failures. Keep all existing visual, duration/easing, idle identity, gradient/shadow, reduced-motion and settled endpoint checks.
- Split the 14 measurements into two named, data-driven groups of seven for each motion preference: controls/button surfaces and decorative shadows/gradient accents. Reuse the measurement loop and unchanged cases, attach the Gravity fixture only to its group, and retain the common test title prefix.
- Remove the duplicate post-sample document-wide transition settlement; the sampled track is already finished and the next sample settles remaining transitions. Wait for paint after sampling only before checking the restored winter endpoint. Keep all 14 measurements in both directions and motion preferences without increasing timeouts.

## Tasks and validation

- [x] Implement the scoped CSS changes, preserving previous text/background work and original line endings.
- [x] Extend the existing winter appearance browser suite with real button/pseudo-element and shadow samples at 0/150/300ms in both directions, gradient/glow samples and animation identity checks, and reduced-motion coverage. Bring owners into view and settle paint before capture; use exact configured durations with sub-millisecond native-timer tolerance. Do not activate form or game actions.
- [x] Run build/TypeScript, source CSS and scoped ESLint/format checks, then focused tests in desktop/mobile Chromium, Firefox and WebKit. Review the diff and record limitations.
- [x] Implement the scoped browser sampler stabilization and pass TypeScript, scoped ESLint, formatting and diff checks.
- [x] Implement the grouped sampler follow-up and pass the 12-case stress run.
- [x] Wait for the switch's actual checked-state commit before sampling, retaining root appearance and visual assertions.
- [x] Run the focused browser matrix, including concurrent WebKit workers, and repeat static checks after browser runs finish.

## Verification

- All 48 focused cases passed across 12 profiles with two workers and zero retries, covering normal and reduced motion. The two groups retain seven measurements each and both appearance directions.
- An additional 24/24 Safari and foldable-cover Chromium cases passed with three workers, three repetitions and zero retries, covering normal and reduced motion after checked-state synchronization.
- Final TypeScript, lint, formatting and diff checks passed.
- Final production build, TypeScript, source Stylelint, scoped ESLint, formatting and CRLF-aware diff checks passed. Source ESLint retains two existing MobileAside hook warnings.
- The focused tests sample button borders/fills, native and animated shadows, gradient accents, preserved animation objects, and settled endpoints. Existing 16 text/card scenarios passed during the earlier combined regression run.
- Live browser probes confirmed and isolated the Firefox/WebKit keyframe-color issue and WebKit background-transition conflict; final tests keep the actual midpoint gradient/shadow assertions.
- Tests settle other native transitions before sampling another property, account for React's state commit, retain infinite animation objects, use native scrolling for rotating decorations, cache the opened mobile drawer, and compare settled shadow values to avoid equivalent Oklab/sRGB serialization differences.
- Article demo button and reading-dot rules received CSS checks only. No DOOM launch or form submission occurred. The full browser suite, deployment and full repository lint were not run; full lint is already known to scan failing generated `.playwright-mcp` artifacts. Previous text/background, mascot and snow changes remain intact.

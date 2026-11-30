# Continuous CSS smoke

## Requirements and diagnosis

Replace the current liquid-like smoke with a quiet, continuously rising atmosphere. No visible reset, back-and-forth sway, whole-scene wave, or simultaneous disappearance. Keep the current scene crop, layer registration, seven image assets, reveal timing, ground, pumpkin geometry, candle and ember behavior. Preserve concurrent pumpkin asset filename updates.

The WebGL shader moves texture coordinates with time-dependent sine waves. Although its cohort weights reach zero at reset, the visible spatial deformation resembles waves; current tests check only that pixels change, not whether motion looks like smoke. The new implementation supersedes the WebGL decision in smoke-natural-flow.md.

## Research and decision

Use independent, overlapping textured smoke layers, each rising, drifting outward and expanding in one direction, fading in and fully out before its invisible reset. This follows the techniques in these original examples:

- [Animated smoke / steam with CSS only](https://codepen.io/mares0909/pen/dpWwwL): three image layers with different timing, upward translation, expansion and zero opacity at both ends.
- [CSS Smoke Effect](https://codepen.io/yanalalmer/pen/vYaLajV): independently staggered textured layers with upward motion, expansion and a fade-in/fade-out envelope. Reuse the motion principle, not external images or source code.
- [Smoke animation](https://codepen.io/jiwonson/pen/gZyYJm): staggered emissions with separate left/right rising paths instead of alternating direction on a single element.
- [CSS Animations specification](https://www.w3.org/TR/css-animations/#animation-delay): negative delays start immediately partway through an iteration. This establishes full overlapping coverage at first reveal instead of waiting for layers to fill in.

Use existing SVG image definitions and CSS keyframes only. No canvas, shader, JavaScript animation loop, new dependency or new smoke image. Six low-opacity emissions (three per existing texture) are sufficient; the existing static haze remains underneath. This approximates smoke with textured emissions, not a fluid simulation. The actual desktop/mobile result must be visually reviewed before acceptance.

## Implementation plan

1. In HalloweenArt.tsx remove the SmokeFlow import, active state, foreignObject and canvas integration. Retain seven image definitions, all non-smoke markup and readiness/error/unmount handling. Simplify the decoded image map to boolean readiness because no consumer needs retained HTMLImageElements. Decode all assets with caught failures and set ready after all settle; do not introduce new loading behavior.
2. Keep the existing static haze at opacity .14 and its current registration. Keep two static registered images for reduced motion only, with a clearly named static-smoke test ID. Add six SVG groups with shared `halloween-smoke-puff` test ID, three violet and three amber. Use outer groups for animated movement and inner groups for existing texture registration: violet translate(200 170) scale(.8 .48), amber translate(150 180) scale(.8 .5). Inner group strengths .30 violet/.26 amber retain approximately the previous average texture intensity when three envelopes overlap. Animation opacity belongs to the outer group.
3. CSS: use one common emission animation, with two directional classes supplying custom properties for horizontal travel and duration, and three phase classes supplying negative delays. Violet duration 15s, delays -2.5s/-7.5s/-12.5s; amber duration 19s, delays -3.167s/-9.5s/-15.833s. All use infinite normal linear animation, gated by data-ready as other scene effects. No alternate direction. Set transform-box:view-box and transform-origin:66% 65%. From translate(0,18px) scale(.94,.96), to translate(-55px,-100px) scale(1.10,1.14) for violet; amber endpoint translate(45px,-120px) scale(1.12,1.16). Use CSS variables for endpoints only if this avoids duplicated keyframes. Opacity 0/0.5/1/0.5/0 at 0/25/50/75/100%. Specify transform only at endpoints so rise and expansion interpolate continuously. Do not animate blur/filter or any parent smoke transform.
4. Static group is hidden by default. Under prefers-reduced-motion:reduce disable/hide puff animation and show the static group immediately alongside existing reduced-motion behavior. Haze stays visible. Switching preference at runtime must work solely through the media query. Delete SmokeFlow.tsx once its sole caller is removed.
5. Update e2e/halloween-motion.spec.ts, preserving staged reveal, candle, asset, failed-decode and appearance-remount tests. Remove WebGL instrumentation/global types, WebGL context-loss tests, and WebGL-specific fallback assertions. Replace them with the behavioral checks below. No unrelated test/spec changes. Mark the previous smoke-natural-flow.md implementation as superseded with a short pointer rather than rewriting historical verification.

## Verification and acceptance

- Read computed SVG transforms at increasing local phases for both paths: Y must decrease and scale must increase without direction reversal. The six phase offsets must yield visible emissions at first completed reveal and sampled times through at least two longest periods.
- For every puff use its actual effect duration/delay to seek immediately before/at/after an iteration boundary. Its own opacity must approach zero on both sides and be zero at the boundary; at least one OTHER puff remains visibly nonzero. Do not mistake constant haze alone for continuous animated coverage. Use Web Animations seeking and wait for animation-frame style updates, as the existing helper does.
- Verify no canvas/foreignObject remains in the smoke group and that normal motion works regardless of WebGL support. Test initial reduced motion and runtime reduce/no-preference toggles: static layers remain visible with no smoke animations in reduce, and emissions resume afterwards.
- Scoped ESLint/Stylelint/TypeScript checks and focused Playwright tests on available Chromium/WebKit desktop and mobile projects. No production build or commit in this task.
- Review a real-time sequence and deterministic frames surrounding puff reset boundaries on desktop and mobile. Compare density, clipping and movement with the steady pumpkin. Adjust only emission duration/travel/opacity if needed; structural or new-asset requirements return to specification first. Automated opacity continuity is necessary but cannot establish perceived naturalness by itself.

## Task status

- [x] Replace WebGL smoke and retained decoded images with six CSS emissions and boolean readiness.
- [x] Add one-direction emission paths, transparent reset endpoints and negative stagger delays.
- [x] Add media-query-only static smoke for initial and runtime reduced motion.
- [x] Remove the unused SmokeFlow renderer and mark its original specification superseded.
- [x] Replace WebGL tests with rise/expansion, overlap/reset and reduced-motion checks.
- [x] Complete focused Chromium desktop/mobile tests and sampled-frame visual acceptance.
- [x] Complete the available Safari verification across the main run and focused reruns.

Verification: TypeScript, scoped ESLint and scoped Stylelint passed. The initial Chromium desktop/mobile run passed 18 of 20 checks; the directional checks sampled a negative animation currentTime before the animation started. Seeking one complete iteration later preserves the requested phase and corrected only the test timing; both focused reruns passed.

The final Chromium desktop/mobile run passed all 20 conditions across the main run and focused rerun. Two initial page.goto load timeouts after a server restart passed on rerun. All 10 Safari motion conditions also passed across the main run and focused reruns. The long boundary scenario took 32.2s and passed with a local review timeout of 60s, assertion timeout of 15s, and one worker; the default 30s scenario timeout was insufficient, and the default 5s readiness assertion was transiently slow. These results cover the browser matrix across multiple runs, rather than one clean standard run. The existing desktop/mobile ghost and appearance-switch checks also passed (64 checks).

Visual acceptance is complete for sampled desktop/mobile frames: desktop css-smoke-0.png and css-smoke-2.png were captured apart in real time, alongside css-smoke-mobile.png and the final desktop/mobile AVIF pumpkin integration. These samples showed acceptable smoke continuity and density, with no clipping. This was sampled-frame review, not continuous video review; automated checks separately cover opacity at each emission reset.

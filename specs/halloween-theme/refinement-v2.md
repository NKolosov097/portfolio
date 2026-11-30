# Halloween detail refinement

## Requirements

The lantern must read as a warm light inside dimensional dark metal, at its current size and gentle swing. The switch pumpkin must be crisp and naturally proportioned at24px, with its stem visible above the track. Investigate reported smoke hesitation after window restore; do not add background work that cannot affect painting. Preserve hero AVIF, localized candle flicker, six CSS smoke emissions, accessibility, reduced motion and stored appearance.

## Visual diagnosis and tasks

### Switch

Current SVG embeds a raster in a24x30 box with preserveAspectRatio=none. This explicitly stretches the source and small photographic detail collapses at icon scale. Replace only PumpkinIcon internals with native vector art; keep24x24 viewBox, overflow:visible and switch/track/thumb dimensions and motion.

Use useId for per-instance gradient IDs. Draw a stem behind the body: path `M11.1 5.2C10.5 .2 11.7-4.1 14.8-5.5L15.5-3.5C13.5-2.5 12.9 1.2 13.3 5.4Z`, fill#675128, stroke#30291a width.6; highlight path `M12 3.8C11.9-.2 12.9-3 14.6-4.5`. The final stem reaches y=-5.5, projecting approximately 3.5px above the track; assert at least 3px against the actual track bounds on desktop and mobile. Body data-testid remains appearance-toggle-pumpkin-body, now a g: silhouette `M12 5C8 2.9 2.4 5.4 2 12.6C1.7 19 6.2 22.5 12 22C17.8 22.5 22.3 19 22 12.6C21.6 5.4 16 2.9 12 5Z`. Fill radial gradient(cx40%,cy30%,r70%): #ffbd59 at0, #e87820 at45%, #9b3811 at82%, #52200f at100%; outline#632a12 width.7. Add restrained dark curved rib seams from8,5 to8,21 and16,5 to16,21, opacity.28, and central lobe highlight. Angular lit eye paths `M5.5 10L10 12.6L6 13Z`, `M18.5 10L14 12.6L18 13Z`; nose `M12 13L10.8 15H13.2Z`; grin `M5.5 16L8.2 17.4L9.2 16.5L11 18L13 18L14.8 16.5L15.8 17.4L18.5 16C17.3 20.2 7.2 20.2 5.5 16Z`. Fill warm#ffe7a0 with dark#7d310c .45 outline. No extra animation/filter/glow on icon. Preserve grayscale original appearance.

Replace raster-alpha test with real vector bounds: body within icon viewBox, stem extends above it, SVG overflow visible, no image child; verify both mobile and desktop switch positions/accessible state still work. Do not delete old asset during this task.

### Lantern

Current pane and overlay are both uniformly pale, flattening the flame and frame. Keep positioning translate(1.2 1.1) scale(.9), handle, frame outer geometry and swing origin. Add scoped gradients using useId: metal linear left-to-right #21150c(0),#b77b31(24%),#503016(42%),#24180d(74%),#d39a48(100%); glass radial centered52%60%, radius65%: #fff1b8(0),#ffc45d(20%),#b96a18(55%),#3c2410(100%). Apply metal to roof/base/side posts with existing slim amber strokes. Dark glass pane remains x9 y10 width6.3 height4.8, now radial filled. Replace the uniformly bright full-pane animated rect with a small radial ellipse cx12.1 cy12.5 rx2.4 ry2.1 (warm#ffd47a center to transparent amber edge), retain lanternLight animation. Flame path stays small and fills#fff6d8; add a narrow hot core with#fffdf1 inside it if visually needed. Add one static reflection path M9.8 10.5L10.6 10.2L10.2 13.4L9.7 13.6Z fill#fff2ce opacity.2. Outer halo keeps current geometry but use radial fill from#ffb94f at center to transparent edge, existing animated opacity. Do not enlarge lantern or add a second drop-shadow filter.

Keep flame test ID and all swing/reduced-motion behavior. Update animation count only if actual animated element count changes, not to hide missing animations. Inspect enlarged crop AND native50px mascot: dark frame and bright core must remain distinguishable. Tests retain position/size/swing/flicker/appearance visibility and reduced-motion checks.

## Smoke diagnosis

Existing implementation has no visibility listener, JavaScript clock, worker or animation pause: six native infinite CSS transform/opacity animations with negative delays and zero-opacity resets. [WebKit explains](https://webkit.org/blog/8970/how-web-content-can-affect-power-usage/) that CSS/SVG animations are suspended in inactive windows; [Page Visibility documentation](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) describes background rAF suspension and timer throttling. A worker cannot force the browser to paint a minimized window.

Headful Chromium CDP minimize/normal probes against the existing preview produced no visibilitychange events, including a second run with Playwright background-throttling overrides removed. A separate-tab/bringToFront probe also produced no visibilitychange events in this environment. These probes did not reproduce an actual browser-hidden lifecycle and cannot establish a restore defect or prove timeline catch-up. They are not evidence that the reported hesitation does not happen.

Decision: no production smoke change in this refinement. The existing CSS has no application-managed pause or delayed restart to remove. A worker cannot ensure hidden painting or eliminate the browser's first restored-frame scheduling delay; forcing background processing is not a supported fix. Do not add a wall-clock resynchronization, worker, visibility handler, will-change, or forced-layout workaround without reproducible evidence. A future targeted fix requires a real affected browser minimize/restore trace distinguishing animation timeline stall from delayed painting, plus before/after first-visible-frame timings. The current report remains a browser-lifecycle limitation, not a verified application defect or a claimed fix.

## Verification

Scoped ESLint/Stylelint/TypeScript and appearance-switch/aside-ghost focused desktop/mobile Chromium and WebKit tests. Keep screenshot reviews at actual rendered sizes. Smoke change requires observed lifecycle/timeline evidence first; current seamless-cycle regression coverage stays. No build, commits, dependency or new asset generation required.

## Converge review — 2026-10-27

Native-size and 3x screenshots were inspected: the lantern has distinct glass lighting, a bright flame and a dark dimensional frame; the vector switch pumpkin is crisp. The initial vector stem remained nearly flush with the track, so the final geometry above extends it to y=-5.5 while preserving the body and lower stem endpoints.

The combined desktop/mobile Chromium suite passed 58 tests before that final stem correction. After the stem correction, all 6 focused geometry checks passed across desktop/mobile Chromium and Safari. Scoped ESLint and formatting checks passed, and the final screenshot confirmed a clean, visibly protruding stem. Lantern TypeScript, ESLint and Stylelint checks passed.

Smoke restore hesitation was not reproduced under a genuine hidden-page lifecycle. No production smoke change or worker was added, and no restore fix is claimed. The browser suspension limits and source links above remain applicable.

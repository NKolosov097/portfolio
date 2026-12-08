# Winter hat appearance transitions

## Specification

- Winter to original: the hidden red mitten emerges from the lower right, reaches the brim, lifts the hat clear of the crown and carries it around the right side behind the ghost. The mitten withdraws behind the body.
- Original to winter plays the same action in reverse: retrieve the hat, place it on the head and withdraw the mitten. Keep the existing artwork and periodic slipping/correction gesture.
- Retrieval must first emerge from behind the lower screen-right side, then rise outside the silhouette before approaching the head. No part may first appear above the crown during the concealed-to-visible rear leg.
- Bobbing, swaying and breathing continue through switches without a restart, a new pivot, a remount or a positional jump. These requirements supersede the previous requirement to restart the winter idle cohort on appearance changes.
- Rapid switches change direction from the current pose. Switching during a periodic correction starts at the displayed pose. No detached hand/hat teleport, visible disappearance in front of the body or exposed crown through the brim.
- The complete stowed hat, including its pompom, remains inside the filled body silhouette. It stays invisible through the first retrieval frames; fading occurs only after full rear containment.
- Initial render uses the selected appearance immediately. Initial and live reduced motion settle at the selected endpoint, with mitten hidden. Tickle, sizing, keyboard access and desktop/mobile layout remain intact.
- No dependencies, image assets, timers or changes to theme persistence or callers.

## Plan

Scope: `AnimatedGhost.tsx`, its CSS module, one focused sibling animation helper if needed, and the active `e2e/winter-appearance.spec.ts`. Update this directory's existing spec/plan where requirements are superseded. No changes to archived Halloween tests, configuration, fixtures or exports.

1. Keep winter SVG definitions/artwork mounted; stowed artwork is hidden by a body silhouette mask and only becomes fully transparent once behind it. The crown clip remains mounted and reveals the complete original outline when the hat lifts. Use explicit view-box origins for body sway/breathe/tickle so accessory bounds cannot move their pivots.
2. Use the winter idle timing (bob/breathe 3s, delay -1.5s; sway 6s) continuously in every appearance, with unchanged shapes/amplitudes. Remove theme-dependent animation name/duration changes. Keep periodic accessory animations phase-aligned initially.
3. Own a finite Web Animations timeline of about 1200ms, analogous to the existing lantern ownership. At wearing endpoint, hat is neutral; hand is hidden at translate(-.5px,1px) rotate(180deg). Hand swings outward then upward to contact (13.3,4.8): translate(-.8px,-5.2px) rotate(0deg). Lift hat by about 3 SVG units while keeping this contact, carry both to the right/outside the body, then lower/shrink/rotate them inward behind its silhouette. At 80%, translate(12px,7px) rotate(60deg) scale(.4) routes retrieval through the lower-right side. The final common carrier uses translate(0,4px) rotate(75deg) scale(.2) around (8,4.55), keeping the full accessory inside the body before fading. Withdraw hidden hand. Use common contact motion for hand/hat once gripped. No body transform belongs to this timeline.
4. Pause periodic accessory tracks for the transition, capturing displayed transforms/opacity first. An in-flight switch reverses owned tracks at their common current time. On wearing completion, release into a neutral correction pose; synchronize the next safe 12s accessory cycle to the continuing idle epoch (defer to the next cohort boundary if the current cycle is already in its correction window). Resume existing CSS correction tracks without restarting body motion. During transition, independently animate crown clipping from the current brim edge to fully revealed crown, and hand reveal from the existing mask to unrestricted reach. Preserve slipped starting poses when leaving winter.
5. Initialize the selected endpoint without a transition. Clean up owned animations/listeners. Live reduced-motion changes settle all gesture tracks and suppress correction tracks; restoring motion respects the stable idle epoch.

## Tasks and validation

- [x] Implement the persistent artwork, continuous idle origins/timing, owned hat/mitten gesture and clipping/depth tracks.
- [x] Update old unmount/reset expectations to stowed-artwork/continuous-idle expectations; retain periodic geometry/contact checks.
- [x] Add finite browser checks for both directions, contact during carry, complete rear containment, full restored outline, rapid reversal, switching from a slipped correction, and unchanged idle animation identity/start time/matrix at a fixed sampled time. Cover reduced motion and tickling, desktop and mobile.
- [x] Run TypeScript, repository lint, focused unit checks and winter/ghost browser tests; inspect native-size and enlarged transition frames. Confirm final diff preserves unrelated user edits.

## Verification

- TypeScript, scoped ESLint/Stylelint/Prettier and all three tickle DOM tests passed. Repository CSS checks passed. Repository ESLint excluding existing `.playwright-mcp` scratch output passed with two existing MobileAside hook warnings; the unfiltered command also scans old generated builds and fails there.
- All 36 focused winter mascot scenarios passed across desktop Chromium, mobile Chromium, Firefox and WebKit. Checks cover rear containment, lower-right emergence, contact, unchanged idle objects/epoch/matrices, slipped-pose capture, reversal, delayed correction and reduced motion.
- Inspected desktop/mobile native-size transition frames and an enlarged rear pose. The user accepted the final trajectory.
- The live reduced-motion mascot test initially isolated a snow-worker canvas transfer error. That workaround was subsequently removed with the [canvas lifecycle fix](../sparkle-canvas-lifecycle.md), restoring real-worker coverage. Production build was not run against the user's active development server.

## Analysis

The current immediate unmount prevents exit animation; theme-specific idle animation names restart motion. Mounted artwork plus owned accessory-only animations address each root cause. Fixed SVG origins also avoid a second source of jumps from changing group bounds. Theme storage, AsideContent and existing Halloween animation ownership remain independent.

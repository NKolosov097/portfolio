# Implementation plan

## Boundaries

Change `src/home-sections/Home/Home.tsx` only to provide a stable surname anchor/ref and mount the decoration in Halloween. Preserve the existing text children and sparkle. Add a local `components/HalloweenSpider/` directory with component, CSS module, pure geometry/gait module and its focused unit test. Add `e2e/halloween-spider.spec.ts`; reuse the existing appearance and browser helpers. Update README only where the new test or component makes its inventory stale. Do not restore HalloweenWeb or modify shared theme behavior. Preserve existing uncommitted assets, specifications and Claude.md/AGENTS.md changes.

## Surface and rendering

Use one absolutely positioned, aria-hidden, pointer-events-none canvas over the surname; CSS size does not participate in layout. The canvas is only a renderer, not the visible text. Its backing store follows devicePixelRatio. A detached canvas caches a white-on-transparent surname mask after `document.fonts.ready`. Read computed font family, size, weight, style and letter spacing. Draw the whole surname as one run to retain kerning. Establish the text baseline from Canvas TextMetrics font bounding ascent/descent and the measured inline text range; do not equate the line box with the ink box. Exclude the sparkle from text measurement. Compare mask bounds against the actual text in native-size visual QA before tuning animation.

Cache mask alpha and its solid pixels in CSS-pixel coordinates (alpha >= 128). Rebuild only after font readiness, language/text change or ResizeObserver size change. Geometry reads never occur in the animation frame loop. If font measurement or geometry is unavailable, omit the decoration until a valid rebuild instead of guessing a rectangle. Keep actual DOM text unchanged and on its existing layer.

Draw the spider in front normally. During the final retreat, subtract the cached glyph mask from the spider canvas with destination-out, so the real letters behind it supply the foreground. Change front/back phase only while the spider is outside opaque ink, or while its body is already naturally crossing a letter edge, to avoid a whole-body pop. The mask must not erase the DOM text or sparkle. Both themes retain identical layout.

## Bounded route

Use a short authored guide on the first K/К and adjacent o/о, converted from measured glyph bounds as specified in `review.md`. Measure character ranges without wrapping individual characters; this preserves shaping. Choose the first letter's left upright at mid-height as home, follow its upper diagonal and bridge to the rounded letter's upper-left/crown. Pause, turn and return to the upright. There is no global pathfinder and no transfer between lines.

Precompute supported transactions along that guide, at increments no larger than 0.04em. For each leg's nominal foot location choose the nearest reachable solid pixel, preferring its own fore/aft and left/right sector. Guide points only steer the body: they never substitute for validating actual contact pixels, intermediate support and leg reach. Shorten the course if it cannot bridge a gap; never fabricate a foothold. At minimum a visible first-letter/second-letter excursion must succeed at the target widths, otherwise report the geometry failure for revision. The fixed guide supersedes the earlier greedy upper-contour route, which can select the dead-end space above the K junction.

Scale the rig from font size: body approximately 0.075em wide by 0.13em long; total spread approximately 0.4em, with a native-size leg stroke near 0.7-1 CSS px. The dark abdomen is longer/larger than the thorax, with restrained warm highlights and no visible cartoon eyes. Four attachment positions on each side make front legs reach forward, middle legs outward and rear legs backward. Tune these small proportions during visual review, keeping the measured-contact requirements fixed.

## Gait and hiding

Keep time, pose and eight foot states outside React state. Use bounded step transactions as detailed in `review.md`: one group of four feet stays planted while the other group completes one planned swing, then swap groups. Groups are L1/R2/L3/R4 and R1/L2/R3/L4. Each transaction fixes its start/end body poses and its four touchdown targets before movement. Validate the full transaction for reach and ink contact. Explicit route pauses stop progress; an active corrective step may finish while the body holds position, which prevents distance-driven deadlock. This supersedes the original continuous phase/distance-only gait proposal. Swing interpolates between two real targets with smoothstep and a small sine lift; touchdown commits the exact target. Initial placement and turns obey the same reachable-contact checks.

Use fixed-length two-bone inverse kinematics per leg, with a short distal tip as the third visible segment. Solve the knee with the law of cosines, clamp numerical cosine to [-1,1], and choose the outward bend consistently for that leg. Reject unreachable targets before solving; clamping must not disguise a disconnected foot. Blend body orientation toward the route tangent, with the return turn spread over several supported poses rather than flipping 180 degrees in one frame.

At the home upright, pause, rotate to align the narrow abdomen with the stroke, then fold legs successively and move behind the actual stroke. Only the retreat uses back-layer masking. Derive the final pose from solid-mask coverage, not an arbitrary timer: its body silhouette must fit within the stroke and the remaining folded tips should disappear by actual mask overlap. If the available stroke cannot hide the whole rig, retain a plausible partially hidden resting pose; do not fade the remaining pixels. Hold this pose for several seconds before the next excursion; a finite first encounter is also acceptable and avoids a reset seam.

One requestAnimationFrame loop performs draw/update only. Prefer a finite encounter ending in the hidden/resting pose. MatchMedia, document visibility and IntersectionObserver gate it; rebuild/rest on language/size changes. Reduced motion renders one supported resting pose and schedules no animation. Clean up all listeners, observers and callbacks.

## Tasks and verification

1. Implement cached glyph sampling and the bounded supported route; test contact membership, counter/gap rejection and reach with small synthetic masks before integration.
2. Implement the fixed-foot gait and renderer; test unchanged stance coordinates, minimum four supports, finite IK coordinates and paused-distance behavior with deterministic time steps.
3. Integrate the decorative canvas without changing heading markup geometry; add lifecycle gates and masked retreat.
4. Browser checks: exact heading strings/rectangles in both appearances, translated surname, pointer/accessibility behavior, font/resize rebuild, reduced-motion changes, appearance toggling, and no continued frames after hiding/unmount.
5. Review an animation sequence at native 1440/390/320 sizes, including close-ups only as supplementary evidence. Confirm that mask and actual glyph strokes coincide, feet do not skate, movement does not look like floating over the title, and retreat hides behind ink only.
6. Run the focused tests, `pnpm check-types`, `pnpm lint`, and `pnpm build`; inspect final diff against these requirements. Lint may encounter existing `.playwright-mcp` scratch imports; report them without changing unrelated files.

If actual font-mask alignment, supported-course generation or believable occlusion cannot meet these bounds, stop and return that concrete failure to specification rather than replacing contact with free-running CSS animation.

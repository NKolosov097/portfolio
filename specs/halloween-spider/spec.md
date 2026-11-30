# Spider on the hero lettering

## Status

Withdrawn at the user's request. Remove the spider, its web, integration and feature-specific tests; preserve the remaining Halloween appearance and heading.

## Former requirements

In Halloween appearance, one small, natural-looking spider walks a short course across the first two or three surname letters, pauses, returns and hides behind the first letter. The surname remains translated. This short encounter satisfies the initial scope; crossing between the name and profession is not required. It supersedes the exclusion of spiders in the Halloween appearance specification. The withdrawn cobweb specification remains withdrawn.

The letters are physical footholds: planted feet remain stationary on visible letter strokes while the body advances. Feet must not slide along with the body or plant in counters, whitespace or the rectangular text box. Legs articulate at joints in staggered steps. The body changes direction gradually and pauses without continuing a walking cycle. Use a dark, subtly shaded abdomen and smaller cephalothorax with eight tapered, bent legs. No cartoon eyes, flat circular body, swinging whole-leg fan or decorative web.

Hiding occurs behind the actual opaque letter strokes. Counters and gaps remain transparent. Do not conceal the spider with a rectangular cover or opacity fade. A short deliberate leg-folding movement may precede hiding.

Preserve exact heading text, selectable text, semantics, font, wrapping, dimensions and the existing surname sparkle. The decoration is inaccessible to assistive technology and cannot intercept input. Original appearance has no spider. English and Russian must work at 320, 390 and 1440 CSS pixels. Respect initial and live reduced motion with a stationary resting pose. Stop animation while the page is hidden or the hero is offscreen; clean up observers and frame callbacks on unmount and appearance changes.

## Acceptance

- Native-size desktop/mobile animation captures show a recognizable, restrained spider, articulate legs, visible planted-foot support, a pause, a turn and letter-stroke occlusion.
- Deterministic geometry checks establish that each stance foot lies on the glyph mask, stays fixed during stance and remains within leg reach. At least four feet support the moving spider. Swing feet are allowed off the surface.
- Occlusion coverage grows through the hiding sequence; no rectangle, opacity animation or teleport is used to imitate hiding.
- Original/Halloween heading rectangles and strings agree; sparkle and selection remain functional. Reduced motion and visibility changes stop procedural updates.
- Run focused geometry/browser tests, TypeScript, lint and production build. Report pre-existing/environment failures separately. Do not claim visual success from DOM tests alone.

No new dependency, sound, cursor interaction, background crawling, pumpkin/lantern changes, commit or deployment is included.

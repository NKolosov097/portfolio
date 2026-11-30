# Tree contour, lights and gifts

- [x] Read the approved findings and plan; locate the existing Home caller.
- [x] Remove the diagnosed broad rear contour, retaining the narrow interior and front branches.
- [x] Preserve the viewBox, layout, existing snow pillows and ornaments.
- [x] Enlarge the nine warm light halos, strengthen their steady cores and add three restrained glints.
- [x] Add muted red, teal and champagne wrapped gifts with shaded faces, ribbons and bows.
- [x] Animate staggered anticipation, 10-unit hops and soft landings on an 8.4-second loop; leave ground shadows anchored.
- [x] Keep all gifts steady and all lights visible with reduced motion.
- [x] Run focused formatting, JavaScript lint, CSS lint and whitespace checks.
- [x] Integration review: compare the contour, glow and gift rest/apex/landing at desktop and mobile size.

## Scope and timing

Only WinterTree.tsx, WinterTree.module.css and this task record are changed. The existing Home layout and dimensions remain untouched. The gifts rest for most of each loop and use delays of 1.2, 3.8 and 6.1 seconds to separate their hops. Motion is CSS transform/opacity only, with no new JavaScript timers, dependencies, filters or rendering loop.

## Verification

- Prettier, ESLint, Stylelint and whitespace checks passed. ESLint only reported an existing stale Browserslist data notice; no dependency update was made.
- Integration review passed at native desktop and mobile size: the duplicate contour is absent, gifts remain within the frame, and the active gift rises while its ground shadow stays centered and fades.
- Gift delays are staggered at 1,200, 3,800 and 6,100 ms. Reduced motion produces zero tree animations; no overflow was introduced at 390 px.
- No artificial unit tests are required for SVG paths or CSS keyframes.

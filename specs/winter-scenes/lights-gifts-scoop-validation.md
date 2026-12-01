# Lights, gifts and scoop validation

Date: 2026-11-14. Specification: [lights-gifts-and-scoop.md](lights-gifts-and-scoop.md).

## Result

The duplicate tree contour is removed. Nine warm lights have visible halos and restrained glints. Three shaded gifts hop separately with anchored shadows. The snowman now gathers snow from its lower body, forms a ball, winds up, releases and settles using connected shoulder and elbow joints.

## Browser review

- Inspected native desktop and mobile scenes in Chromium at 1440 x 1000 and 390 x 844. The tree remains inside its existing frame and the unwanted rear path is absent. Screenshots: `.playwright-mcp/tree-gifts-desktop.png`, `tree-gifts-mobile.png` and `tree-gift-apex.png`.
- Gift pose inspection covered rest, apex, landing and recovery. The active gift rises approximately 10 rendered pixels on desktop, briefly squashes on landing and returns to its exact resting bounds. Its shadow center remains fixed while opacity changes from 0.45 to 0.2 at the apex and 0.5 on landing. The three delays remain staggered.
- Live snowman screenshots and animation pose inspection confirmed lower-body contact, progressive ball formation, connected joints, upper-body/head movement and a grounded base. The ball is absent at activation/contact, fully formed at 580 ms and hidden at 1050 ms release. Screenshots: `.playwright-mcp/scoop-live-contact.png`, `scoop-live-lift.png`, `scoop-mobile-contact.png` and `scoop-mobile-lift.png`.
- Fresh desktop keyboard and mobile touch sessions verified localized Russian/English labels and visible flight starting at scale 1. Initial flight diameters were 11.66 px and 8.86 px, matching the respective SVG circle diameters of 11.67 px and 8.87 px within browser pixel rounding. The origin comes from the transformed hand at the release callback; the moving hand can advance by one frame before portal inspection.
- The screen impact retains its existing artwork and remains pointer-transparent. The full sequence releases the action guard after completion and can replay.
- Switching to original appearance during pickup removes both scenes and prevents a delayed overlay. Switching back restores a working snowman.
- Reduced motion produces zero tree and snowman gesture animations, no flight and an 800 ms stationary mark that cleans up. No new horizontal overflow at either checked width; no page errors in fresh contexts.

## Automated checks

- `node node_modules/typescript/bin/tsc --noEmit --pretty false`: passed, exit 0.
- Focused Vitest run of `WinterSnowman.dom.test.ts` and `src/configs/i18n/locales.test.ts`: 23 tests passed. Coverage includes release/completion timing, transformed geometry, repeat guard, cancellation during pickup, unmount cleanup, reduced motion, replay and locale parity.
- Both implementation owners completed scoped ESLint, Stylelint, Prettier and whitespace checks. Only the existing stale Browserslist-data notice was reported.

## Limits

No production build, full repository suite, Firefox, Safari or physical-device run was performed. Unrelated form/backend behavior was not exercised and no contact messages were sent. The previously documented 320 px layout limitation is unchanged. No dependencies, commits or deployment were added.

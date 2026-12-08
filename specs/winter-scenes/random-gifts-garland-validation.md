# Random gifts and garland validation

Date: 2026-11-14. Requirements and implementation plan: [random-gifts-garland.md](random-gifts-garland.md).

## Browser evidence

- Inspected the running local preview in Chromium at native 154 x 240 desktop and 77 x 120 mobile tree sizes. Removed rear loops and replaced the front cable with four downward-sagging spans, tucked behind the snow pillows. Nine bulb centers follow the curves. Screenshots: `.playwright-mcp/tree-garland-final-desktop.png` and `.playwright-mcp/tree-garland-final-mobile.png`.
- Observed real scheduled events across desktop and mobile sessions. Every gift moved; the same red gift performed both hop and rock, and teal performed hop and shiver. Mobile event starts at approximately 4225, 7006, 10968, 15238 and 17992 ms showed different pauses and permitted natural repeated choices rather than a fixed cycle.
- Sampled native motion at start, intermediate positions and finish. All three profiles remained inside the SVG frame and returned to exact resting bounds. The hop still shrinks/fades its separate anchored shadow; rocking and shivering leave the shadow steady.
- Enabling reduced motion during an active action cancelled it immediately: zero tree animations and `none` transforms on all three gifts. Disabling reduced motion started a fresh delayed action.
- Switching to original appearance during an active action removed the tree and cancelled its native animation (`idle`). Switching back started a new working random sequence.
- No horizontal overflow at 1440 or 390 px. An earlier dev load emitted a transient hydration warning; subsequent fresh original and winter contexts both had no console errors. No tree hydration mismatch was reproduced.

## Checks

- `node node_modules/typescript/bin/tsc --noEmit --pretty false`: passed, exit 0, including the new DOM test file.
- `node node_modules/vitest/vitest.mjs run src/home-sections/Home/components/WinterTree/WinterTree.dom.test.ts`: 16 tests passed. Coverage includes all nine gift/action combinations, fresh random choices and pauses, legitimate repeats, no overlap, hidden/reduced cancellation and restart, and StrictMode cleanup.
- Scoped ESLint, Stylelint, Prettier and whitespace checks passed. ESLint reported only the existing stale Browserslist-data notice. The task checklist records implementation verification; the specification, plan and validation report also passed Prettier.

## Limits

No full production build, repository-wide suite, Firefox, Safari or physical-device run. Random draws can legitimately repeat a gift or action, and an individual gift is not guaranteed to move within a fixed interval. No dependencies, contact messages, commits or deployment were added.

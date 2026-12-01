# Random gifts and natural garland

- [x] Read the approved diagnosis and plan; confirm Home is the sole caller and needs no change.
- [x] Replace fixed gift loops with independent random gift/action/pause choices for every event.
- [x] Add bounded hop, shiver and rock profiles with exact resting endpoints; animate only the hopping gift's anchored shadow.
- [x] Own scheduling and animation cancellation in one effect, including visibility, reduced-motion and StrictMode cleanup.
- [x] Remove the looping rear cable and draw four specified quadratic spans behind the snow pillows.
- [x] Place the nine bulbs, halos and corresponding glints at the supplied quadratic coordinates.
- [x] Add deterministic DOM coverage for all gift/action combinations, fresh pauses/choices, non-overlap, cancellation and restart.
- [x] Run focused DOM tests, ESLint, Stylelint, Prettier and whitespace checks.
- [x] Integration review: native desktop/mobile garland, varied motion, theme switching, reduced motion and TypeScript.

## Scope

Only WinterTree files and this task record change. Existing responsive layout, drawing dimensions, ornaments and gift placement are preserved. Motion uses one recursive timeout and finite native Web Animations; there is no render loop, new dependency or unrelated change.

## Verification

- Focused DOM tests passed: 16 cases cover every gift/action pair, fresh and repeated choices, variable pauses, non-overlap, pending/active cancellation, safe restart and StrictMode listener cleanup.
- Prettier, ESLint, Stylelint and whitespace checks passed. ESLint only reported an existing stale Browserslist data notice; no dependency update was made.
- Integration review passed for native desktop/mobile artwork and all three finite motion profiles. Gift poses remain inside the SVG and return to rest; the garland has no stray loops.
- Reduced motion stops every tree animation. Active preference changes and original/winter switching cancel motion and restart safely.
- TypeScript passed including the new tests; an independent integration test run also passed all 16 cases.

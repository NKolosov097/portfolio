# Winter review fixes

## Specification

- Preserve all animation assertions, tolerances, retries and browser projects.
- Native heading reversal checks must seek animation time without waiting for a screenshot. Mask coverage and computed-style checks must still wait for an actual painted seek.
- Compare both ghost brim and clip endpoints in the root ghost SVG coordinate frame. Retain body motion and all body-local, contact, hand and eye measurements while excluding drawer and viewport movement.
- Make pending-entry cancellation clicks commit in order without a browser round trip between clicks.
- Correct the frost preview instructions for winter opt-out, the off-season and the mobile profile drawer without changing preview behavior.
- Leave the shared `revealAside` helper and animation implementation unchanged.

## Plan and tasks

- [x] Separate heading clock seeking from painted seeking; use clock-only seeking in the reversal test and commit cancellation clicks in one browser task.
- [x] Normalize the two final screen-space edge measurements through the inverse root SVG screen matrix. Review every helper consumer for coordinate assumptions.
- [x] Read `isWinterSeason` in the preview guidance and describe opening the existing profile drawer on smaller screens.
- [x] Run formatting, lint checks, the production build and the affected browser checks, recording evidence below. Increase only the Firefox multi-cycle reversal test budget based on measured duration.

## Validation evidence

- Confirmed the reported Firefox timeout occurs at a screenshot used by the shared seek helper, although this test only asserts native animation state.
- Confirmed every `winterGeometry` consumer compares alignment, relative tilt or a previous pose; none requires absolute screen positions. The existing `bodyLocal`, hand, contact, reveal and eye coordinates remain unchanged.
- `node node_modules/prettier/bin/prettier.cjs --check e2e/winter-heading-snow.spec.ts e2e/winter-appearance.spec.ts src/app/aside-frost-preview/page.tsx specs/winter-review.md`: passed.
- `node node_modules/eslint/bin/eslint.js e2e/winter-heading-snow.spec.ts e2e/winter-appearance.spec.ts src/app/aside-frost-preview/page.tsx`: passed; only the existing stale Browserslist data notice was printed.
- Local production Webpack build: passed.
- Both affected tests passed twice under Firefox and tablet WebKit with zero retries: 8 passes.
- Firefox heading reversal durations were 24.7s and 16.9s against the default 30s test budget. Only this repeated native-animation test uses `test.slow` under Firefox to allow CI headroom; all assertions, individual assertion timeouts, retries and browser projects remain unchanged.

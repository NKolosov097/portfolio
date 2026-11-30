# Snowman interaction tasks

- [x] Read the approved interaction/depth specification and inspect current snowman, caller, form boundary, motion and DOM-test patterns.
- [x] Add the localized native button, focus/hover affordances, synchronous single-shot guard and throwing-arm windup while preserving dimensions and placement.
- [x] Add the measured screen-space flight and temporary body-portal smear, with soft irregular lobes, packed snow, powder and short trails.
- [x] Add finite cleanup, Escape/resize/motion-change cancellation and the stationary reduced-motion mark.
- [x] Add focused DOM tests for activation, guard, current hand measurement, completion/replay, cancellation, unmount cleanup and reduced motion.
- [x] Run focused tests, locale parity, formatting, lint and style checks; review results.
- [x] Integration review: keyboard/touch activation, animation phases, mid-flight appearance switching, viewport overlay and mobile sizing.

## Scope

Only WinterSnowman files, the Contact wrapper's pointer-events declaration, the new `contact.throwSnowball` translation key in both locales and this record are changed. Contact integration, dimensions, spacing and all form/backend behavior are preserved. No dependency, network call, audio or idle animation loop is introduced.

## Verification

- Focused interaction DOM suite: 10 tests passed, covering native activation semantics, synchronous repeat guard, current hand coordinates, completion/replay, Escape/resize/motion cancellation, windup cancellation, unmount timer/listener cleanup and reduced motion.
- Existing locale suite: all 8 tests passed with the new key present in English and Russian.
- Scoped Stylelint passed after normalizing four keyframe selectors to percentage notation. Scoped ESLint passed; the initial successful run reported only the existing outdated Browserslist-data notice.
- Scoped Prettier and whitespace checks passed. Locale changes add only the new translation key; no unrelated content was rewritten.
- The first DOM run exposed an assertion that counted jsdom's focus task as a shot timer. The test now measures the pre-shot timer baseline and directly verifies one hand measurement for repeated synchronous clicks.
- Integration review approved the final desktop snow smear after softening its asymmetric edges and curved scrape gaps. The full-motion sequence lasts 3.3 seconds, while reduced motion uses an 800 ms stationary mark.
- Integration review verified Enter, Space and mobile touch activation at 390 px, one overlay under repeated activation, Escape removal, focus retention, appearance-switch cleanup, reduced-motion behavior, pointer transparency and no new mobile overflow.
- Integration review reported final TypeScript checks passed and a fresh isolated browser context had no console errors in either appearance.

## Limits

No whole-repository lint or unrelated form/backend suite was run for this isolated interaction. The documented pre-existing 320 px page-sizing limitation is unchanged. No contact messages were transmitted during validation.

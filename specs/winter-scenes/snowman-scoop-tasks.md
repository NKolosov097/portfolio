# Snowman scoop tasks

- [x] Read the approved gesture specification and geometry refinement; inspect current animation, portal lifecycle and focused tests.
- [x] Replace the rigid gesture with nested shoulder/elbow transforms following the 1600 ms pose table, with the reaching arm in front of the body.
- [x] Add a temporary body scoop mark, falling snow grains, gradual hand-held snowball formation, upper-body lean and head tilt while keeping the base grounded.
- [x] Move release to 1050 ms and cleanup to 4100 ms, preserving the existing 600 ms flight and 2450 ms impact.
- [x] Measure the transformed circle center and true diameter through its screen matrix; start the flight visible at matching size and preserve the previous arrival size.
- [x] Extend DOM coverage for release timing, current geometry, rotated mobile diameter, pickup cancellation, longer cleanup, replay and reduced motion.
- [x] Run focused tests, ESLint, Stylelint, Prettier and whitespace checks.
- [x] Integration review: live gesture and key poses, body contact, connected joints, desktop/mobile release continuity and reduced motion.

## Scope and timing

Only WinterSnowman files and this task record are changed. The accessible action, labels, single-shot guard, existing impact artwork, portal, cancellation, contact spacing and form behavior remain intact. No dependencies or idle loops are introduced.

The held ball grows from the body between 430 and 580 ms, stays attached through windup, then disappears at 65.625% of the 1600 ms gesture: 1050 ms. The portal measures that same transformed circle at release. Its true diameter uses the circle radius and screen-matrix scale instead of the inflated axis-aligned bounds of a rotated SVG circle. Release plus flight plus impact gives 4100 ms total. Reduced motion still uses only the existing 800 ms stationary mark.

## Verification

- Focused DOM suite: all 15 tests passed. Coverage includes no launch before 1050 ms, exact 4100 ms completion/replay, current transformed release coordinates/diameter, rotated mobile geometry, single-shot guard, pickup cancellation, unmount cleanup in all phases and reduced motion.
- Scoped ESLint, Stylelint and Prettier passed. ESLint reported only the existing outdated Browserslist-data notice. Whitespace checks were clean.
- Integration review confirmed the contact/gather poses visibly touch the lower body, the ball is absent at rest/contact, fully formed at 580 ms and hidden at release.
- Fresh desktop keyboard and mobile touch review measured initial flight diameters of approximately 11.66 px / 8.86 px, matching the held SVG ball's approximately 11.67 px / 8.87 px. The portal starts at scale 1 and remains pointer-transparent.
- Integration review confirmed reduced motion has no arm/body/flight animation and cleans up normally, with no browser errors or new overflow at 390 px.

No contact messages were transmitted by these isolated component tests. Integrated TypeScript and locale verification belong to integration review; no unrelated form/backend suites were run for this gesture-only change.

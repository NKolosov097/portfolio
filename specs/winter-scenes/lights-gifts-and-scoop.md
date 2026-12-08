# Tree silhouette, glowing lights, gifts and a natural snow scoop

## Findings

The tree's extra left contour comes from the broad rear path filled `#102c2b`, beginning `m91 22-13 33`. Browser isolation of that path removes the apparent second tree while preserving the front branches. The narrow dark central path is useful interior depth and is not the unwanted contour.

The snowman currently rotates one rigid arm for 400 ms and immediately reveals a preformed ball; flight starts at 250 ms. There is no contact with its body, no elbow motion and no pickup-to-release continuity. These are the causes of the mechanical gesture.

## Tree requirements and plan

- Own only `src/home-sections/Home/components/WinterTree/**` and `tree-lights-gifts-tasks.md`.
- Remove the confirmed broad rear `#102c2b` path. Keep the front branch tiers and narrow central depth path. Do not hide the symptom by darkening it or add another whole-tree outline.
- Preserve the viewBox, responsive dimensions, Home placement, existing snow pillows and ornaments.
- Make the existing nine lights visibly luminous at native size: small warm-white cores, larger soft radial halos and a few restrained glints. Halos may slowly breathe in two or three staggered groups; bulbs must stay lit, never strobe or blink off. Avoid heavy SVG filters.
- Add three small shaded wrapped gifts resting on the snow at the base, inside the current `180 280` viewBox. Use muted red, deep teal and champagne paper/ribbons with clear front/top/side faces and bows. Place two beside the trunk and one slightly forward; do not cover the entire lowest branch tier or change scene dimensions.
- Gifts occasionally hop individually, with a short anticipation squash, 8–12 SVG-unit lift, gentle landing squash and return to rest. Each gift rests for most of a roughly 7–9 second loop; stagger their hops so they do not jump together. Ground shadows stay on the snow, shrinking/fading during flight. Keep motion within the scene.
- Use CSS transform/opacity animation on small SVG groups, no JavaScript timing or render loop. `prefers-reduced-motion: reduce` stops hops and light pulsing while preserving visible steady lights and gifts. All artwork remains pointer-transparent and decorative.
- Run focused format/style/lint checks. Browser review must compare the contour, visible glow and gift rest/apex/landing at native desktop/mobile size. No artificial unit tests for static paths or CSS keyframes.

## Snowman requirements and plan

- Own only `src/home-sections/Contact/components/WinterSnowman/**` and `snowman-scoop-tasks.md`.
- Preserve the accessible button, localized label, single-shot guard, body portal, current snow smear, cancellation and reduced-motion behavior. The change is the pickup/throw gesture and its release timing, not a new screen-impact design.
- Use a two-part articulated throwing arm, anchored at the existing shoulder `(131,87)` with an elbow at `(151,76)` and the hand/held-ball center at `(167,51)` in its rest pose. Nest the forearm transform under the upper arm so the elbow remains attached. Render the reaching arm in front of the body during contact; do not let the body hide the pickup or let the arm detach.
- The motion visibly reaches to the right side of its own lower snowball, around `(137,130)`, gathers snow, lifts it beside the head, winds up, throws forward toward the viewer, follows through, and settles. The ball is absent before pickup, grows from snow at the contact point and remains in the hand continuously until release.
- Add a shallow temporary shaded scoop mark at the contact point and a few small falling snow grains during pickup. Restore the body naturally during recovery; no permanent missing chunk. Keep the scarf and face readable.
- Support the gesture with a subtle upper-body lean and small head tilt toward the gathering hand, reversing with the throw. The base snowball remains grounded. Do not move the entire button or its focus outline.
- Use a 1,600 ms gesture with the following pose guide, rotating the forearm relative to the upper arm. Angles may be adjusted by at most a few degrees to maintain visible snow contact, but phase times and release must stay fixed:

| Time     | Upper arm | Forearm | Action                                      |
| -------- | --------- | ------- | ------------------------------------------- |
| 0 ms     | 0 deg     | 0 deg   | Rest; no ball                               |
| 320 ms   | 70 deg    | 100 deg | Hand reaches lower body                     |
| 480 ms   | 74 deg    | 104 deg | Short scooping sweep; snow begins gathering |
| 580 ms   | 65 deg    | 95 deg  | Ball formed and starts lifting              |
| 900 ms   | -20 deg   | 30 deg  | Ball beside head; windup                    |
| 1,050 ms | -55 deg   | -25 deg | Forward release; held ball disappears       |
| 1,200 ms | -70 deg   | -20 deg | Follow-through                              |
| 1,600 ms | 0 deg     | 0 deg   | Settle at rest                              |

- Animate smoothly through these poses with slower reach/gather and a faster forward throw, not equal-speed stop/start steps. The held ball scales up during contact (approximately 430–580 ms); it must not pop into existence at activation.
- Measure the current transformed hand at the 1,050 ms release for the portal flight. Use the held ball's real rendered diameter as the flight's initial diameter, so it does not jump in size on mobile. Keep the existing 600 ms perspective flight and 2,450 ms impact fade, making full-shot cleanup 4,100 ms after activation.
- Use the circle's `getScreenCTM()` and local center/radius for measurement. Its rotated axis-aligned bounding box overestimates its actual diameter (browser observation: 15.53 px bounds versus 11.67 px painted diameter). For uniform scale, diameter is `2 * r * hypot(matrix.a, matrix.b)`; transform the local center through that matrix. Cover a rotated matrix in the focused test.
- The release timer, arm pose and held-ball visibility must agree. Keep timings explicit and documented; no general animation framework. The held ball stays visually attached throughout pickup/windup.
- Reduced motion remains the 800 ms stationary mark, without any scoop, arm, body, falling-grain or flight motion. Existing Escape/resize/media-change/unmount cleanup remains intact during the longer pre-release gesture.
- Extend the existing focused DOM tests for no launch before release, measured current hand coordinates/diameter at release, new cleanup duration and cancellation during pickup. Preserve replay, synchronous guard and reduced-motion tests. Run the test plus focused lint/style/format checks.

## Acceptance

Inspect a complete live loop and seek key gesture poses: contact, gathered ball, windup, release and recovery. Confirm the ball comes from the body, joints remain connected and the launched ball starts at the visible hand with matching size on desktop and mobile. Inspect tree lights and staggered gifts at rest/apex/landing, and reduced motion for both scenes. Verify TypeScript, focused tests, original/winter switching and no new layout overflow. Do not send contact messages, add dependencies, commit or deploy.

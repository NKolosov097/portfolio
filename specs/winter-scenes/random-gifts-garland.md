# Random gift motion and natural garland

## Specification

Every gift can perform every motion. Select a fresh random gift, action and pause for each event, without assigning a permanent motion to a color or replaying a fixed sequence. Include a hop, a quick shiver and a slower rocking motion. Keep the scene calm between events and preserve gift placement, shading and grounded shadows.

The garland must hang naturally from the branches, with soft downward sag, lights attached to the cable and no loose loops or tails outside the tree. Preserve the luminous lights, ornaments, snow and current responsive dimensions. Reduced motion keeps the gifts still and lights steady.

## Diagnosis and scope

The rear cable path beginning `M88 58c32 3` produces visible stray loops around the left edge and a trailing end at the bottom. The front cable is four disconnected, mostly diagonal sweeps; several light centers do not sit precisely on it. Remove the rear path completely and replace the front sweeps.

Only `WinterTree/**` and this iteration's task record are implementation scope. `Home.tsx` is the sole caller and needs no changes. No snowman, page garland, layout, locales, dependency or configuration edits are required. Existing unrelated workspace changes must remain intact.

## Plan

1. Replace fixed infinite gift hops and per-color delays with a small component-local native Web Animations scheduler. Bind the three existing gift groups and their separate shadows through the SVG ref. Keep random values out of render/server markup. One recursive timeout chooses a gift uniformly, an action uniformly from all three profiles and a new rest interval of 1600-4200 ms. Start the next event only after the previous motion plus its new rest; repeated random choices are allowed. No animation is permanently assigned to a gift and no fixed cycle is used.
2. Motion profiles: hop about 10 SVG units with anticipation and landing squash, duration about 850 ms; shiver with 3-4 small alternating horizontal offsets (up to 2 units) and rotations (up to 3 degrees), about 600 ms; rock around the bottom center with alternating rotations up to 9 degrees and diminishing settling, about 1100 ms. All profiles end at exact identity. Shadows remain anchored; only hop shrinks/fades its shadow. CSS retains transform-box/origin and the existing light glow. Use transform/opacity only, no frame loop, dependency or general animation framework. A small local profile/helper file is allowed for readability.
3. A single effect owns scheduling, animations and reduced-motion/visibility listeners. Cancel the pending timeout and active animations on unmount, hidden document or reduced-motion activation. Restart with a fresh random pause when eligible again. No timer or gift motion in reduced mode; preserve CSS reduced-motion handling for lights. StrictMode cleanup must leave no orphaned work.
4. Remove the rear garland. Draw four warm muted cable spans with round caps and 0.65-unit stroke, behind the snow pillows so attachment points tuck under snow. Use these quadratic paths as the specified geometry: `M80 56 Q93 78 106 59`, `M62 97 Q88 123 117 101`, `M46 143 Q89 183 134 146`, `M36 218 Q90 247 149 223`. No visible connecting tails are needed: the hidden sections wrap behind the branches. Preserve the separate short ornament hangers.
5. Put the nine light cores and halos on these curves: first span at t=0.5; second at t=0.25 and 0.75; third and fourth at t=0.15, 0.5 and 0.85. Evaluate the quadratic coordinates once when authoring, not per frame. Move glints with their corresponding bulbs. If snow occludes a cable section, lights may still rest on the snow; no detached bulb centers. The integration review may refine only attachment geometry if the native-size result shows a loose end.
6. Add focused deterministic DOM tests using fake timers and controlled randomness/native-animation mocks. Demonstrate each gift can receive each action, fresh choices and variable pauses across events, no overlap, exact cleanup on unmount/hidden/reduced mode and safe restart. Tests must check behavior rather than SVG path snapshots. Run scoped tests, ESLint, Stylelint and Prettier. Integration review checks actual motion variety, rest/apex/settling, garland at desktop/mobile sizes, theme switching, reduced motion and TypeScript.

## Execution

Continue with the existing tree implementer and current checkout. The request provides the behavior and visual correction directly; no further user decision is required. Record tasks in `random-gifts-garland-tasks.md`. Return an implementation blocker if these requirements conflict with the existing component rather than expanding scope.

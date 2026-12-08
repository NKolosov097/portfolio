# Snowball interaction and tree depth

## Intent and scope

Make the winter snowman throw a snowball toward the viewer when activated, leaving a pleasing temporary snow smear on the screen. Refine the tree because its current broad flat snow shelves read as a flat illustration. Preserve existing placement, dimensions, winter-only visibility and original appearance layout. This update supersedes the original prohibition on snowman interaction; icicles remain excluded.

## Snowman requirements

- The snowman itself is a native `type="button"` action with localized English/Russian accessible name and tooltip, visible keyboard focus, pointer cursor and a restrained hover affordance. Mouse, touch, Enter and Space activate the same interaction. No visible text label is required.
- A click starts a short throwing-arm windup (approximately 250 ms), followed by a snowball departing from that hand's current screen position. The ball travels toward the central viewport and grows with accelerating perspective for approximately 600 ms, as if approaching the viewer.
- Impact produces a soft, irregular white/icy-blue snow smear on the viewport, not a perfect circle: a dense snow center, translucent feathered lobes, scattered powder and several short downward trails. It briefly spreads/flattens, holds, then gently thins/fades. Target total sequence length 3–3.5 seconds; impact size approximately `min(560px, 76vmin)`.
- Keep the effect local to part of the screen, never a full whiteout, flash, screen shake or permanent obstruction. The overlay never intercepts pointer input or changes scroll/layout. It must appear over the page rather than being clipped by the contact section.
- Allow only one sequence at a time; repeated activations while active do not queue or accumulate effects. After cleanup it can be activated again. Preserve keyboard focus on the snowman; use `aria-disabled` plus a synchronous guard rather than disabling a focused native button.
- Escape, component unmount (including switching appearance), viewport resize, and changing reduced-motion preference cancel and remove active effects. Clear all timers/listeners on cleanup. No idle render loop, new dependency, audio, network request or persistent state.
- Reduced motion uses a small, low-opacity stationary snow mark near the snowman for a brief fade (at most 900 ms), with no traveling/enlarging ball or throwing animation. Keep the interaction discoverable and repeatable.
- Preserve form behavior and the 24 px normal-flow spacing. Do not transmit contact messages during tests.

## Snowman implementation plan

- Own `src/home-sections/Contact/components/WinterSnowman/**`, the `.snowman` pointer-events rule in `Contact.module.css`, and only new snowman translation keys in `public/locales/en.json` / `ru.json`. Keep `Contact.tsx` integration intact unless a necessary minimal adjustment is identified.
- Reuse the current SVG and `useId`. Wrap the illustration in a visually unstyled native button. Separate the throwing arm into a transformable SVG group; show a small held snowball during windup, then launch from its measured screen coordinate.
- Use a single active-shot state and a ref guard, finite CSS keyframes, and a `createPortal` overlay into `document.body` only during an active shot. A small colocated `SnowballEffect.tsx` is acceptable if it keeps drawing separate from interaction. Typed CSS custom properties can carry measured origin coordinates to the flight animation. Keep state management local, deterministic and compact.
- Use finite timer cleanup for the sequence and effect-scoped Escape/resize/media-query listeners; avoid an elaborate animation state machine. Add intent comments above functions and nontrivial hooks. Use `VoidFunction` for parameterless void callback types.
- Add a focused `WinterSnowman.dom.test.ts` using the repository's React `act`/createRoot and jsdom patterns. Cover activation and single-shot guard, timer completion/replay, unmount cleanup, Escape/resize cancellation and reduced-motion behavior. No artificial red-first process is required.
- Run the focused test, ESLint, Stylelint and Prettier on owned files. Record tasks/checks in `snowman-interaction-tasks.md`.

## Tree requirements and implementation plan

- Own only `src/home-sections/Home/components/WinterTree/**` and `tree-depth-tasks.md`. Keep the existing viewBox, layout CSS and data-testid contract.
- Replace the flat broad snow wedges with rounded, shaded snow pillows. Each shelf needs a bright upper-left crown, a cool blue-gray underside and a narrow cast shadow on needles beneath it. Use gradients local to each shape so every tier has depth, rather than one global wash over the whole tree.
- Give evergreen boughs front/rear separation, dark cavities around the trunk, uneven branch tips and restrained fine needle strokes at the front edges. Break up the repeated triangular silhouette while retaining the slender footprint.
- Add a thin curved string of lights weaving in front of and behind branches. Use small softly glowing warm-white bulbs and a few shaded muted red/champagne baubles (approximately 4–6); no blinking, spinning or extra interactions. Decorations must remain legible and restrained at 120 px mobile height.
- Keep the snow base grounded with a soft contact shadow. Lighting direction matches the snowman: upper left. Use economical static SVG shapes/gradients, no new bitmap assets, heavy filters or rendering engines.
- Run focused formatting/style/lint checks. No unit tests are needed for static drawing changes; visual review at actual desktop and mobile size is required.

## Integration acceptance

Review the tree at desktop/mobile size, and snowman windup, flight, impact, spread and fade in browser. Verify keyboard and touch-sized activation, repeat guard, cleanup, original/winter switching mid-flight, reduced motion, overlay pointer transparency and absence of new overflow. Run TypeScript and the focused interaction test. Preserve the documented pre-existing 320 px page-sizing limitation.

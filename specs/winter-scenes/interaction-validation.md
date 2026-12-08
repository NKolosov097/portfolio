# Snowball interaction and tree depth validation

## Automated checks

- `node node_modules/vitest/vitest.mjs run src/home-sections/Contact/components/WinterSnowman/WinterSnowman.dom.test.ts src/configs/i18n/locales.test.ts`: 18 tests passed across two files (10 interaction tests and 8 locale checks).
- `node node_modules/typescript/bin/tsc --noEmit --pretty false`: passed on the final implementation.
- Focused ESLint, Stylelint, Prettier and whitespace checks passed for the changed files. ESLint reported the existing outdated Browserslist dataset notice.

## Browser verification

- Desktop screenshots inspected the tree at 240 px height and the snowman's windup, perspective flight, impact and fade. The final snow smear uses an asymmetric soft silhouette, low-opacity curved scrape gaps, powder and short downward trails.
- Mobile screenshots at 390 by 844 confirmed the tree remains readable at 120 px height and the impact stays localized without new overflow.
- Native Enter and Space activate the snowman and retain focus. Repeated activation produces only one shot. Escape removes both the effect and busy guard, allowing replay.
- A fresh mobile context with touch emulation successfully activated the action with a tap. Fresh contexts in original and winter appearance produced no console errors.
- Switching to original appearance during a shot unmounted the effect. Resizing the viewport and changing reduced-motion preference both removed the active effect and released the guard.
- Reduced motion created only a stationary `snow-mark` fade, no flying ball, and cleared it after 800 ms. Full motion completes after 3.3 seconds and supports another activation.
- The overlay is attached to the document body, spans the viewport and is pointer-transparent; hit testing at the impact center returned the underlying form input.
- English and Russian translation keys are present; the Russian accessible action name was verified in the browser. No form submissions or network actions were triggered by the interaction.

## Scope and limits

The tree's viewBox, responsive dimensions and placement are unchanged. Contact spacing and form behavior are unchanged. No dependencies, audio, idle loops, icicles or deployment were added. The existing 320 px desktop-scrollbar layout limitation is unchanged. Full production build, unrelated form/backend suites and Firefox/Safari were not run.

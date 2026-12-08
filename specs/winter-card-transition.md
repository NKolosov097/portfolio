# Appearance card background transition

## Specification

- Extend the text-color behavior to blocks whose backgrounds switch between `rgb(32 32 32 / 40%)` (`#20202066`) and `rgb(28 46 70 / 45%)` (approximately `#1c2e4673`).
- Interpolate the background over 300ms with the same ease-in-out timing, in both directions. Preserve initial rendering, text transitions and hover motion.
- Respect reduced motion with immediate background endpoints. Keep other palettes, theme persistence, decorative artwork and dependencies unchanged.

## Plan

Extend the existing transition lists on AboutMe `.advantage` and Resume `.favoriteToolItem` with `background-color 300ms ease-in-out`. Add an equivalent background transition to `.g-popup__content` in globals, combining its existing color transition with its background transition so neither shorthand overwrites the other. Extend the corresponding reduced-motion rules.

Runtime inspection confirms that external `.g-popup` and `.g-menu` surfaces remain `rgb(56, 52, 56)` across themes: Gravity's component CSS owns their actual background despite the inherited seasonal token. They are outside the requested changing palette and need no new transition. Leave their existing appearance and popup opacity/transform tracks intact. The popup content does use the requested palette; test that owner with a minimal mounted fixture.

The only Gravity Card usage is the aside, which overrides this token with its separate background; no new `.g-card` rule is needed. The footer has a fixed separate token and is excluded. No component, caller, fixture, config or export changes are needed.

## Tasks and validation

- [x] Update the three CSS files, preserving existing transition timing and line endings.
- [x] Extend the existing winter appearance browser tests to sample real card backgrounds at 0/150/300ms in both directions, check ease-in-out and preserved hover transition durations, and verify reduced motion. Include popup content with a minimal mounted browser fixture.
- [x] Run build/TypeScript, scoped CSS/ESLint/format checks, and focused browser checks on desktop/mobile Chromium, Firefox and WebKit. Inspect the scoped diff and record limitations.

## Verification

- Production build, TypeScript, all source CSS checks, scoped ESLint and formatting passed. Source ESLint retains two existing MobileAside hook warnings.
- All 16 background/text scenarios passed across desktop/mobile Chromium, Firefox and WebKit, including both directions, intermediate colors, ease-in-out, exact configured 300ms timing, preserved 400ms card hover tracks and reduced motion. The background scenario also passed five consecutive mobile Chromium runs.
- Browser tests bring each owner into view and wait for a rendered frame before capture and between controlled transitions. They assert exact CSS duration and allow sub-millisecond precision in the native animation timer. This avoids first-render races and fractional timeline failures without retries or product changes.
- Final scoped diff preserves previous text, mascot and snow work. Full repository lint was not repeated because it scans existing generated `.playwright-mcp` files and fails there; the full browser suite and deployment were not performed.

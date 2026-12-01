# Winter tree depth refinement

- [x] Read the approved refinement specification and inspect the existing tree and its Home caller.
- [x] Preserve the 180 by 280 viewBox, decoration attributes, CSS sizing and placement.
- [x] Replace snow wedges with twelve separate rounded pillows, each receiving its own upper-left light falloff and cool underside through object-bounding-box gradients.
- [x] Add narrow cast shadows, a dark interior, overlapping front/rear evergreen branches and fine needle strokes.
- [x] Weave a subtle curved light string through the boughs; add nine warm-white bulbs and five shaded muted red/champagne baubles.
- [x] Preserve the snow drift and soft ground contact shadow without filters, bitmaps, animation or dependencies.
- [x] Run focused formatting, ESLint, Stylelint and whitespace checks.
- [x] Integration visual review at actual 240 px height.
- [x] Integration visual review at actual 120 px height.

## Scope

Only WinterTree.tsx and this checklist are changed by the refinement. The existing CSS module, Home integration, layout and test ID remain unchanged. The illustration remains static, pointer-transparent and hidden from assistive technology.

## Verification

- Prettier passed for the component, existing CSS module and this task record.
- ESLint passed for WinterTree.tsx; the only output was an existing stale Browserslist data notice.
- Stylelint passed for the unchanged CSS module.
- `git diff --check` passed for owned paths.
- Integration review confirmed shaded snow and branch depth with restrained ornaments at desktop size and at the 120 px mobile height, with no new overflow.
- Static artwork requires no artificial unit test. No dependency update was made.

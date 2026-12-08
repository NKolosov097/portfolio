# Snowman implementation tasks

- [x] Read the approved specification and plan, locate the Contact caller, inspect the complete Form boundary and existing SVG/context patterns.
- [x] Add a static, decorative SVG snowman with unique paint-server IDs, shaded snow volumes, muted red scarf, tiny coal/carrot details, twig arms and a grounded snow base.
- [x] Render after the entire Form only in winter appearance, aligned right in normal flow with a 24 px gap and responsive 150 px / 114 px scene heights.
- [x] Run focused formatting and style checks, then self-review owned changes.
- [x] Integration review: TypeScript, responsive browser checks, both locales, appearance switching, reduced motion and validation-error flow.

## Scope and checks

Contact has one page caller in `src/app/page.tsx`. The existing form owns its attachments, validation and result messages; it remains unchanged. No fixtures, exports, configuration or backend behavior require edits.

The illustration and its spacing are both removed in original appearance. Its SVG is hidden from assistive technology, cannot receive focus and ignores pointer input. The component adds no effects, loops or animation.

## Verification results

- Passed focused Prettier checks for both Contact files, both WinterSnowman files and this task record.
- Passed stylelint for both owned CSS modules and `git diff --check` for the Contact changes.
- Self-review confirmed normal-flow placement, unique paint-server IDs, phone dimensions, winter-only spacing and pointer-transparent artwork/wrapper.
- Visual review at 1440 × 1000 and 390 × 844 confirmed the artwork and placement.
- Focused ESLint passed on both owned TSX files during final verification; its only output was the existing stale Browserslist data notice.
- TypeScript and browser acceptance checks completed; see [validation.md](validation.md). No artificial unit tests were added for static artwork, as specified.

PowerShell blocks the `pnpm.ps1` shim in this environment; successful checks used `pnpm.cmd` without changing execution policy.

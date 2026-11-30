# Winter tree tasks

- [x] Read the approved spec, plan, Home markup, styles and existing decoration patterns.
- [x] Locate Home callers and consumers of its CSS module; preserve the shared skeleton layout.
- [x] Add a static, instance-scoped SVG with irregular evergreen boughs, shaded snow, seven white lights and a snow base.
- [x] Render only in winter, immediately after the existing profession; keep SnowText markup unchanged.
- [x] Place the slender 240 px scene at the desktop hero's lower right, move into flow at 1360 px and below, and center at 1024 px and below.
- [x] Run focused formatting, JavaScript lint and style checks on owned files.
- [x] Integration review: inspect both locales, specified viewport widths, short viewports, reduced motion and appearance switching.

## Scope and verification

Only the WinterTree component directory, Home.tsx, Home.module.css and this checklist are changed by this task. Existing unrelated modifications are preserved. No dependencies, tests, backend behavior, commits or server changes are required for this static illustration.

Desktop artwork is 154 px wide and 240 px high, fitting the observed 190 px minimum spare text width on the capped wide hero. Browser verification confirmed both locale bounds at the 1361, 1440 and 1441 px transitions. At narrower widths the decoration follows the profession in normal flow, so its height cannot intersect the text.

## Check results

- Prettier check passed for all five owned files.
- ESLint passed for Home.tsx and WinterTree.tsx. Its only output was an existing stale Browserslist data notice; no dependency update was made.
- Stylelint passed for Home.module.css and WinterTree.module.css.
- `git diff --check` passed for owned paths.
- TypeScript and browser acceptance checks completed; see [validation.md](validation.md). Static SVG artwork has no new behavior requiring an artificial unit test.

# Winter scenes validation

This records the initial static scenes. The later interactive snowman and tree refinement are covered by [interaction-validation.md](interaction-validation.md).

## Completed checks

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit --pretty false` passed.
- Focused ESLint, Stylelint and Prettier checks passed for the changed components and styles. ESLint reported only stale Browserslist data.
- Whitespace checks passed for the modified tracked source files.
- Chromium geometry checks covered English and Russian at widths 320, 390, 768, 1024, 1100, 1280, 1281, 1360, 1361, 1440, 1441 and 1920 px. No tree/text intersections occurred. At widths 390 px and above neither decoration crossed the viewport or caused horizontal overflow.
- Visual inspection covered the desktop hero and contacts at 1440 × 1000 and both mobile scenes at 390 × 844. Short windows at 390 × 568 and 1440 × 600 kept the tree within its hero without overflow.
- An empty contact submission displayed three invalid fields. The snowman remained 24 px below the expanded form. No POST request occurred; a temporary request guard also prevented accidental transmission.
- Switching to original appearance removed both illustrations and their wrappers: the hero ended at its profession heading and Contact ended at its form. Switching back restored both.
- Reduced-motion inspection confirmed zero artwork animations. Both SVGs have `aria-hidden="true"`, `focusable="false"` and `pointer-events: none`.

## Existing limitation

At a 320 px desktop-browser viewport with a 15 px scrollbar, the document's existing 320 px minimum width exceeds the 305 px content viewport. The same 320 px scroll width occurs in original appearance with both decorations removed. The snowman's SVG box follows the existing content right edge at 310 px; its painted figure remains inset. This change does not increase the existing overflow. Global page sizing was left outside this task.

## Scope

No backend behavior, dependencies, navigation, icicles or existing animation systems changed. No deployment or commits were performed. Full production build and cross-browser suites were not run for these static decorations.

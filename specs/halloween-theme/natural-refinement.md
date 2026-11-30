# Natural Halloween refinement

## Requirements

- Remove cobwebs and the spider entirely; defer them to a separate task. Keep the heading text, spacing, wrapping and original surname sparkle.
- Interior light may flicker subtly, but no flame sprite or shape may move, stretch or slide within the pumpkin.
- Both pumpkins need matte natural skin, soft shallow ribs and restrained contrast rather than caricatured deeply grooved surfaces.
- Smoke remains visible continuously after its entrance; overlapping emissions must never all fade out together.
- The switch pumpkin must retain its complete natural silhouette with no cropped edge. Preserve proportions rather than stretching it to fill a square. The existing 24px thumb slot and track placement stay unchanged; a small transparent safety margin takes precedence over the former full-bleed painted-body bounds.
- Preserve the 1.2-second staged reveal, appearance persistence, stable headings and reduced-motion behavior.

## Root implementation tasks

1. In Home.tsx remove both HalloweenWeb imports, both instances and all webStyles wrappers/classes. Restore plain surname span with styles.lastName, existing lastNameHead/lastGlyph/sparkle markup; h3 is plain Software Engineer.
2. Delete only these obsolete files: src/home-sections/Home/components/HalloweenWeb/HalloweenWeb.tsx, src/home-sections/Home/components/HalloweenWeb/HalloweenWeb.module.css, e2e/halloween-web.spec.ts. No recursive deletion. All paths resolve within this workspace. Mark specs/halloween-theme/web.md as withdrawn by this revision; preserve it as historical specification.
3. In AppearanceToggle.tsx point the existing SVG image to /assets/img/halloween/switch-pumpkin-natural.webp. Keep SVG/image geometry and accessible switch behavior. Update the PumpkinIcon comment: decorative natural-proportion thumbnail with safe transparent edges, rather than claiming full-bleed painted bounds.
4. In e2e/appearance-switch.spec.ts keep the existing track geometry test but rename its description to 24px image box rather than painted/full-bleed body. Add no-web assertions to the existing default Halloween test. Add one asset regression test: load/decode the new image in the browser, draw to a same-size canvas, inspect alpha, require every pixel on all four outer edges to be transparent and substantial nontransparent content within. This prevents unsafe thumbnail trimming. Preserve all existing heading/cookie/keyboard coverage.

## Asset preparation

Prepare a new transparent natural pumpkin with generous empty margins. Inspect the full silhouette before resizing. Preserve its aspect ratio; fit it inside a 94x94 area and place it centrally in a 96x96 transparent thumbnail. Do not use fit:fill. Keep the old image as reference, not a runtime dependency.

## Parallel hero scope

The hero task owns HalloweenArt, its assets and motion tests: natural matched lit/unlit pumpkins, opacity-only light and always-present overlapping smoke. Coordinate only through this spec; root does not modify that component during its implementation.

## Verification � 2026-10-26

- Production Next.js build passed, including TypeScript checks.
- All 100 appearance-switch and Halloween-motion tests passed across Chromium, mobile Chromium, WebKit and mobile WebKit (2.6 minutes).
- Scoped ESLint passed; hero CSS Stylelint and TypeScript also passed during implementation.
- Production preview at localhost:3100 verified seven scene assets, zero web decorations and no candle-light transform. Reviewed desktop, mobile and reduced-motion screenshots.
- Firefox could not be checked because the installed Playwright Firefox fails while creating an empty page before loading the application. Physical devices and their GPU performance were not checked.

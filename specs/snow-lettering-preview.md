# Snow on the hero lettering: visual comparison

## Specification

- Provide a separate, local comparison page showing snow resting on the exact heading “I'm Nikita Kolosov”, with the existing Inter font and winter colors.
- Show four clearly different treatments: a thin dusting, soft snow caps, wind-shaped drifts, and deeper caps with a few small icicles. Keep the blue letters readable and make the second treatment the recommended starting point.
- Include direct links and short credit to internet references. Clearly distinguish the drawn adaptations from the source examples.
- Keep the current hero, winter behavior, existing changes, dependencies and configuration untouched.
- The comparison must remain readable at desktop and 375px mobile widths, with no horizontal page overflow. Decorative snow is hidden from assistive technology.

## Plan

Create only `public/snow-lettering.html`, a standalone HTML/CSS/JavaScript prototype served by the existing app or a static server. Reuse `/assets/font/Inter/Inter-Variable.woff2`, winter background `#0c1118` and lettering `#8fd3ff`. Use live text and decorative inline SVG caps positioned against individual letter tops, accounting for lowercase height, narrow glyphs and punctuation. Keep snow static: this comparison concerns settled snow, and the portfolio already has snowfall. No libraries or unrelated controls.

Show four generous preview panels with the two-line heading and “Software Engineer” context. Add a short recommendation and these original references:

- Nicolas Jesenberger, Responsive Snow Button: https://codepen.io/nicolasjesenberger/pen/YzBJVLw (soft cap silhouette).
- Robouk Designs, Snow capped text: https://robouk.com/tutorials/photoshop/snow_text (thin buildup and blue contact shading).
- Glen Smith, Custom Snow Text: https://glensmith.co.uk/photoshop/tasks/custom-snow-text (individual letter variation).
- Ardent Designs, Inkscape snow caps: https://www.youtube.com/watch?v=q6XVk4Ed3Aw (vector caps).

These are visual references; do not copy source code, images or fonts from them. All four displayed variants are original adaptations.

Scope: this specification and the standalone public prototype only. No production callers, exports, fixtures or configuration need changes. Existing browser tooling may check the prototype without adding a permanent test suite.

### Render correction

The first browser render showed detached caps and clipped thin snow. Anchor each cap to the actual ink top: after the font is ready, measure the glyph with a canvas context at 100px, calculate `(lineHeight - fontBoundingBoxAscent - fontBoundingBoxDescent) / 2 + fontBoundingBoxAscent - actualBoundingBoxAscent`, and express the resulting top in `em`. Use a `0 0 width height` SVG viewBox, with the snow base at the glyph ink top (overlap by about 1px at 56px). Scale snow dimensions in `em` so resizing keeps the contact. Add a subtle blue contact shadow. Restrict snow on N, K, and v to their two upper stroke tips rather than bridging empty space. Start icicles at the bottom of the cap. Keep a complete accessible heading once per panel and allow reference links to wrap on mobile. Do not hide overflow to conceal clipping. Align examples by reserving the same description height across panels.

## Tasks and validation

### Fourth variant: fuller Nikita and snow in letter recesses

N right-stem contact correction: at the corner crest, the actual right stem becomes fully opaque at raster x129; the current snow side ends at x128 and rounds back to x125, leaving an antialiased seam. Extend only N's corner-side x from `right.x + 1` to `right.x + 2 * OVERLAP_PX` (x133), preserving the existing 3px corner rounding, upper/bottom shape logic, material and diffuse shadow. Explicitly extend the floor horizontally to that wall at `right.y + OVERLAP_PX` before rising vertically to the crest; the previous direct line from the floor to the crest slanted away from the wall near its bottom. This overlaps the opaque stem and keeps the full snow side in contact. All other glyphs must retain their exact paths. Inspect the enlarged N and check mask coverage over the opaque stroke at several heights, plus mobile fit.

Verified N's snow mask fully covers raster x129 at y118,130,145,158 (alpha255 at every sampled height). Inspected the large N crop after correcting both the overlap and vertical side; the open seam is removed. Only N's glyph path changed, with no mobile overflow at 375px and no page errors. Other snow and the broad diffuse shadows remain unchanged.

Current correction and presentation: the user clarified that the last shadows read as a thin outline; they want a broad smooth shadow below overhangs. The SVG filter's 1.3–1.4 sampling-pixel blur becomes less than 0.5 CSS pixels at 64px type, which explains the outline. Increase both hanging/interior shadow blurs to about 9 sampling pixels with an 8–9 pixel downward offset, reduce opacity to about 0.25, and use a dark neutral blue rather than a luminous rim. Expand filter regions so the diffuse falloff is not clipped. Spread a much lighter underside gradient across the lower half of the snow instead of concentrating dark color in its last fifth. Preserve all path definitions, material grain, lips and positions.

The user also requests ONLY the fourth variant, very large. Mount only `deep-snow` (retain the existing other preset data), use one full-width panel and a responsive heading `clamp(52px, 17vw, 260px)`, with page/panel padding that fits 320/375px screens. Show a short fourth-variant enlarged-preview label, keep original credits below, and do not introduce controls. Verify one preview panel, eight shaded lip paths, unchanged path arrays, broad blur in source units, no overflow at 1440px/375px/320px, and inspect just the enlarged selected heading in the browser and chat screenshot.

Verified the diffuse-shadow correction and single-preview presentation in Chromium at 1440, 375 and 320px. The initial 18vw heading wrapped at 320px; 17vw corrected it, retaining exactly two display lines at each width (244.8px type at desktop). One panel and all eight shaded lips are present; all saved path definitions are unchanged and no page errors or horizontal overflow were found. Both shadow filters use nine sampling pixels for blur and offset at opacity 0.25, with lighter, more gradual underside fills. Inspected and displayed only the selected enlarged heading. Production hero and other browser engines remain unchecked.

Underside shadows: strengthen the soft shade on the lower parts of all hanging snow in the fourth preview, while retaining bright white upper faces and every path unchanged. Include the four interior lips (N/k/K/v) and four existing main-cap lips (m, first o, a, s). Deepen only the lower gradient colors of the interior material and slightly strengthen its downward contact shadow. Mark main-cap paths with an actual lip, only in `deep-snow`, and give them a mostly white gradient with a softly shaded lower fifth and a small downward shadow; avoid the interior displacement effect on these outer caps. Remove the parent blue halo for these newly shaded lip SVGs while retaining the old shadow on unaffected paths. No geometry/volume changes, new dependencies or changes to the first three previews. Inspect enlarged/mobile images and verify four interior plus four main-lip targets, exact path-array preservation and unchanged first-three-panel images.

Verified eight shaded lips (four interior and m/a/first-o/s main caps), resolving the intended gradient/shadow styles. Inspected the 3x Chromium crop and 375px page: upper snow faces remain bright while lower lips have stronger cool shading and downward contact shadows. All path definitions and first-three-panel screenshot hashes are unchanged; no page errors or horizontal overflow. Production hero and other browser engines remain outside this prototype refinement.

Interior material refinement: the user asks for more natural styling inside the letters. The current flat white interior fills and blue halo resemble cut-out inserts. Keep every path, snow volume, placement and hanging lip unchanged. Only the four fourth-preview interior paths (`data-snow-inner-lip`, N/k/K/v) receive a matte material: a mostly white vertical gradient with a subtle pale-blue underside, deterministic very fine low-contrast grain, and a small muted contact shadow. Remove the broad parent blue glow for SVGs containing these interior paths, retaining the existing cap shadow on their non-interior paths. Use a single zero-size, absolutely positioned inline SVG definition block and CSS scoped to the existing marker; no assets, dependencies, controls or new layout. Validate exact path-array preservation, pixel-identical first three previews, material rendering in enlarged/mobile Chromium images and absence of clipping/page errors.

Material validation: inspected the 3x Chromium crop and 375px page after adding the shaded matte fill and contact shadow. A second styling pass added a slight low-frequency powder rim: vertical-only displacement bounded to two sampling pixels (inside the existing three-pixel overlap), with a 0.35-sampling-pixel edge softening. No horizontal displacement is applied. All path definitions remain byte-identical and the first three previews remain pixel-identical to their saved images. All four interior fills/filters resolve; no page errors or horizontal overflow were observed. Production integration and other browser engines were not checked.

Internal hanging lips: add one small rounded downward lip on the existing interior snowbank in each of `N`, `k`, `K` and `v`, in the fourth preview only. Preserve snow volume, upper silhouettes, retaining-stem contact, the right-upper k cap and all other letter geometry. Use a small smooth cosine-squared bulge in each patch's sampled bottom, at about the middle of N/K/v and slightly to the right in k. Cap depth at `min(0.04em, 0.25 * run span)` (about 2–2.5px at 64px type), with half-width around 0.22 of the run. Smooth the local lower samples to round the V valley tip; keep endpoints and all upper/side controls unchanged. Reuse one short helper for the corner bottoms and v's recess bottom; t must retain its original path. Inspect enlarged/mobile images and verify exactly N/k/K/v interior paths changed, while the first three previews and existing m/o/a/s lips remain unchanged.

Verified four inner-lip markers (`N`, `k`, `K`, `v`) and changes only to the corresponding fourth-heading glyph paths. The upper curve/side-control suffixes match their saved originals exactly; all other glyph paths and the first-three-panel screenshot hashes are unchanged. Inspected a 3x Chromium heading crop and the 375px page; no page errors or horizontal overflow were found. Production hero and other browser engines were not changed or checked.

Additional hanging lips: add exactly two more soft attached lips only in the fourth preview, on `m` in “I'm” and the first `o` in Kolosov. Reuse `buildRunPath`'s existing rounded lower-edge bulge, with the same approximately 0.07em maximum depth. For `m`, choose its widest sampled run instead of its narrow first run; place the lip on its right arch. For the first `o`, place it on a shoulder. Pass exact letter-position context from `renderVariant`; other repeated `o` letters must stay unchanged. Preserve all current N/k/K corner drifts, the k upper-arm cap, a/s lips, t/v snow, the other glyphs and the first three previews. Check enlarged/mobile browser images and compare glyph paths to ensure only these two letters changed.

Verified the two additional lips in a 3x Chromium heading crop and the 375px page. Only fourth-heading glyph path arrays at indices 2 (`m`) and 10 (first `o`) changed; all other glyph geometry and the first-three-panel screenshot hashes are unchanged. Exactly two extra-lip markers are present, with no page errors or horizontal overflow. Production integration and other browser engines remain outside this prototype change.

Current refinement: increase settled snow visibly inside `N` and lowercase `k`, and also add snow to the upper recess of uppercase `K` in Kolosov. Preserve the separate cap on the upper-right arm of lowercase `k`, plus existing `t`/`v` patches, all other snow and the first three previews.

Implementation plan for this refinement:

- Use separate corner runs from the first ink surface for `N`, `k`, `K`: normalized ink-x regions `N` 0.52–0.79, `k` 0.20–0.61, `K` 0.20–0.52, discarding points within the top 20 sampling pixels so the tall stems themselves are excluded. Split supported runs normally. These regions reach the inner side of the retaining vertical stem; do not use the old lower-arm surface.
- Replace the thin extra band on `N` with a visibly fuller corner drift. Add a drift in `k` and in `K` without replacing lowercase `k`'s upper-right cap. Each drift follows the sampled diagonal along its bottom and meets the adjacent vertical stem at its side: the right stem for `N`, the left stem for `k`/`K`.
- Form a low, softly rounded top across each corner accumulation, with a straight side aligned against the existing vertical stem, rather than another isolated oval or upright droplet. At 200px sampling, raise the rounded crest about 6–9 pixels above the higher diagonal endpoint and extend the side to the actual corner (about one sampling pixel beyond the lower endpoint). The filled wedge should connect to both supporting diagonal and stem; preserve blue letter strokes and readability. Keep this localized shape separate from the existing thin cap algorithm.
- Render these corner additions only in the fourth preview. Tag them `data-snow-corner="N|k|K"` as well as the existing pocket marker. Expect seven total additional paths: N, k upper-arm cap, k corner, K corner, t twice, v. Reuse cached raster data; no new controls, dependencies, animation or production integration.
- Verify all three corner markers, visibly increased snow volume compared with the saved image, unchanged original k upper-arm/t/v paths, pixel-identical first three previews, and enlarged/mobile screenshots without clipping or page errors.

Verification of this refinement:

- Added settled corner drifts in `N`, lowercase `k` and uppercase `K`, with bottoms on the measured diagonal and sides adjoining the retaining stem. Inspected the 3x heading crop and the 375px page.
- All three corner markers and seven total additional paths are present. The pre-existing lowercase k upper-right cap and t/v path strings are unchanged. First-three-panel screenshot hashes match the saved baseline exactly.
- A before/after screenshot comparison found visible white snow area increasing from 98 to 177 pixels on `N`, 55 to 144 on `k`, and 74 to 168 on `K` at the desktop preview size.
- Desktop/mobile checks passed without page errors or horizontal overflow. Production hero and unrelated files remain untouched; other browser engines and a full application build were not checked.

Latest correction for `N` and `k`: the leveled basin arch over a strongly sloping support looks like an upright detached droplet. For these two letters only, reuse the existing shallow contour-following `buildRunPath` band instead of the leveled `buildRecessPath`. Keep `N` on its existing inner diagonal support. Move `k` to normalized x 0.62–0.92 on its first ink surface, retaining only points at most 60 sampling pixels below its highest point; this selects the upper face of the right upper diagonal arm, excluding both former interior positions and the lower arm. Keep `t`, `v`, the first three panels, fullness and hanging lips unchanged. Inspect the fourth heading at 3x and mobile width and check there is still exactly one additional path per `N`/`k`.

Verified this latest placement in a 3x Chromium heading image: `N` has a shallow layer following its inner diagonal rather than the earlier upright basin blob; `k` has a cap on the right upper arm (raster bounds x96–126, y102.5–115), with no former interior blob. Five expected additional paths remain, the first three panels are pixel-identical to their saved baseline, mobile width 375px does not overflow, and no page errors were observed.

Placement correction for `k`: the user wants the upper recess between the vertical stem and upper diagonal, rather than the central fork above the lower diagonal. Select the first upward ink transition near normalized x 0.29–0.55, replacing the second-transition selection. Remove the old middle patch; keep exactly one `k` patch and leave all other snow unchanged. Verify the enlarged `k` crop and the five expected recess markers.

Verified the corrected upper placement in a 3x Chromium crop: the `k` patch starts at raster x63/y116, adjacent to the vertical stem and above the upper diagonal. Exactly five recess patches remain (`N`, `k`, `t`, `t`, `v`); the previous middle patch is gone. Mobile width 375px has no overflow and no runtime errors were observed.

Requirements:

- Refine only the fourth (`deep-snow`) preview. Slightly increase snow on the word “Nikita”, retaining the low rounded form and existing attached lips.
- Add small supported accumulations inside `N`, the inner fork of `k`, both exposed edges of the `t` crossbar, and the inner valley of the final `v`.
- Preserve the first three previews exactly, as well as the production hero, source links, layout and dependencies.

Plan:

1. Pass word-position context from `renderVariant` to `renderGlyph`; apply the fullness adjustment only to “Nikita” in `deep-snow`. Modestly increase the width-limited depth ratio from 0.24 to at most 0.30 and overlap from 3 to about 5–6 sampling pixels. Do not restore tall cones. Existing cap depth alone cannot increase this word because its narrow caps already hit the width limit.
2. Retain the existing first-ink samples for upper caps, additionally retaining full column profiles for recess selection. For `k`, also collect the second transparent-to-opaque transition in each column, which is the upper face of the lower diagonal arm. Keep all coordinates in the existing 200px padded raster.
3. Select small supported recess runs in normalized ink-width coordinates: `N` near 0.62–0.78 on the first surface (above its descending diagonal, adjacent to its right stem); `k` near 0.55–0.72 on its second surface (inside the fork); `t` on both first-surface crossbar shoulders, about 20–40 sampling pixels below its highest ink point; `v` near 0.38–0.62 on its first surface (the inner valley). Split disjoint runs rather than bridging unsupported space. These regions are tuned to this fixed Inter heading; document that limit if needed.
4. Render these extra patches only in `deep-snow`. Their bottom follows the selected real supporting surface with slight overlap. Their top is a low rounded accumulation, partially leveled across a concavity rather than simply painting the entire deep V-shaped surface with a uniform strip. Taper both ends back to their own support and keep the filled patch connected. No pointed icicles or floating shapes.
5. Independently inspect the fourth heading at 3x scale and 375px mobile width. Confirm a recess patch for `N`, `k`, `v`, two patches for `t`, slightly fuller Nikita, no runtime errors or clipping. Compare captured first-three-panel images with the baseline to confirm they remain unchanged.

- [x] Implement the fourth-variant-only fullness and five supported recess patches.
- [x] Inspect enlarged/mobile images, verify scope and record results.

Fourth-variant validation:

- The fourth preview has exactly five additional supported patches: one in `N`, one in the lower-arm fork of `k`, two on the crossbar edges of `t`, and one inside `v`. All use actual raster transitions; the extra top-stem fragment initially selected for `N` was excluded.
- Inspected the 3x heading crop and mobile page. Replaced an initially pointed recess profile with a single rounded cubic curve. The existing small hanging lips remain.
- Image comparison confirmed that the first three panels are pixel-identical to their saved baseline. In the fourth panel, the visible white snow area on Nikita increased from 300 to 459 pixels at 64px type, including the new interior patches.
- Chromium checks passed at 1440px and 375px: loaded Inter, four accessible headings, matching viewport/document widths, five recess markers confined to the fourth variant and no page errors.
- Production hero, source links and dependencies remain untouched. Other browser engines and the full application build were not checked for this standalone prototype refinement.

### Soft caps and a few hanging snow lips

Additional requirements:

- Add a few small, rounded hanging lips of snow on selected letters. They must stay joined to the existing snow cap, with a broad neck and rounded end; do not add detached droplets or pointed icicles.
- Remove the tall cone-shaped silhouettes, especially on narrow vertical strokes and dots. Keep snow low, soft and pillowy while preserving contact with the sampled letter contour.
- Preserve the four-panel comparison and the production portfolio unchanged. Do not add controls, animation, libraries or alternate text rendering.

Plan and tasks:

1. In the shared `buildRunPath`, limit snow height by the sampled run width (roughly 0.22–0.25 of its span) as well as the existing per-variant depth. Replace the high-amplitude sine mounds with a low, rounded half-ellipse profile, with only slight smooth variation. Keep the existing contour-aligned lower boundary except at intentional lips.
2. Extend that same lower boundary with one smooth cosine-squared bulge on the first supported run of `m`, `a`, and `s`, in the soft/drift/deep variants. Limit the extension to about 0.06–0.075em (roughly 4px at 64px type), taper smoothly at both ends and vary its position slightly per letter. No hanging lips on the thin dusting example or narrow strokes.
3. Remove the old pointed icicle helper and its config, replacing the fourth example's label/copy with a deep, soft snow treatment. Rounded lips replace its pointed icicles. Retain the existing reference links.
4. Inspect browser screenshots at 1440px and 375px and an enlarged crop: verify short rounded caps on narrow strokes, continuous attached lips, no sharp cones, no clipping or runtime errors. Check that any lower-edge departures from the supporting contour are limited to those intentional lips.

- [x] Apply the height limit, soft profile and attached rounded lips.
- [x] Inspect desktop/mobile and enlarged browser renders and record the result.

Validation of soft caps and lips:

- Inspected a 3x desktop heading crop and the 375px page render. Narrow stems and dots now have low rounded caps; `a` and `s` have small attached, rounded lips. The narrow first run of `m` deliberately skips the lip.
- Checked 28 narrow-stroke caps across the four variants: maximum height/span ratio was 0.232, below the 0.28 check threshold. Both selected lips extend about 14px at the 200px sampling size (4.48px at 64px type), join the cap throughout, and return to the supporting contour at both ends.
- Desktop/mobile checks confirmed four accessible headings, loaded Inter, matching document/viewport width, no remaining pointed-icicle helper and zero page errors.
- No production hero integration, unrelated edits, new dependencies or other browser-engine checks.

- [x] Create the standalone comparison according to the plan.
- [x] Confirm the four variants, complete visible heading, local font and original source links.
- [x] Inspect a desktop and mobile browser render; check for runtime errors and horizontal overflow.
- [x] Review the final scope and record remaining limits.

## Verification

### User-reported defect: flat bases do not follow the letter surface

The initial visual acceptance was incorrect. A small distance to a glyph's bounding top does not establish support across the snow's width. The flat SVG bases bridge the curved shoulders of `m`, `a`, `o` and `s`, making the snow look like an unrelated strip. Earlier contact-offset checks remain historical and are insufficient for this requirement.

Correction requirements:

- The lower edge of each snow patch follows the actual upward-facing outline of the letter. It overlaps the ink slightly and never bridges an empty part of a glyph.
- Rounded letters carry snow along their crown; diagonal and separated strokes carry separate patches. Accumulation tapers naturally at patch ends. Keep the letter blue and readable.
- Reuse the four comparison panels and fix their shared geometry, without modifying the portfolio's production heading, dependencies or unrelated work.
- Inspect enlarged browser screenshots of `m`, `a`, `o`, `s`, `N`, `K` and `v`, as well as the complete heading at desktop and mobile widths. Do not recommend a variant solely because layout/metric assertions pass.

Implementation plan:

1. Rasterize each distinct glyph once with the existing loaded Inter 700 font at a fixed 200px size into a padded transparent canvas. Preserve its baseline and advance width.
2. Read alpha pixels to extract the first ink pixel per x column. Retain only upper shoulders within about 0.10em of the glyph's own highest ink pixel, and split runs at missing columns, steep discontinuities or unsupported gaps. No character-specific guessed flat caps.
3. Build each patch as a band: bottom samples follow that measured contour with about 0.02em overlap; top samples subtract a smoothly varying snow depth. Taper the thickness at both ends, using broad smooth mounds rather than repeated sharp lobes. Express the SVG dimensions and positioning in em so the same measured contour scales with the text. Keep the canvas coordinate origin consistent with the DOM letter's line box.
4. Keep existing style variants as small depth/asymmetry differences. A short icicle may extend from a supported part of the deep cap into the glyph, anchored to the actual sampled contour. Remove obsolete flat-cap classification and bounding-box placement helpers.
5. Render before/after crops through locally installed Playwright Chromium, inspect the images, and check page errors, font loading and clipping at 1440px and 375px. Direct browser MCP currently reports an unavailable browser host; this is a documented local Playwright run, not a claim that Chrome/Playwright MCP is connected.

Correction verification:

- Reproduced the old failure on an enlarged Chromium screenshot. An independent pixel comparison found unsupported snow columns on `m` (18.6%), `o` (28.4%), `k` (73.5%) and `t` (50.7%). This confirms why the earlier highest-point check passed while the snow looked detached.
- Replaced flat cap geometry with per-column raster outlines sampled at 200px and cached per glyph. Patch bottoms follow the upward-facing outline; thickness tapers at the ends.
- Repeated the independent check at 1440px and 375px: no unsupported columns in the soft-cap example, allowing at most 2 CSS pixels below or 3 pixels of overlap above the lower edge for contact and antialiasing.
- Inspected the complete page, desktop/mobile heading crops and a 3x desktop detail. Curved lower snow edges now track the crowns of `m`, `a`, `o` and `s`; separated strokes have separate patches.
- Four complete headings, Inter font loading, matching page/viewport widths and zero runtime page errors verified at both widths. The old recommendation label is removed pending the user's visual choice.
- No direct Playwright/Chrome MCP server was connected: the available computer-use MCP reports a missing browser host. Verification used the already installed local Playwright with Chromium 151. No browser plugin, package or configuration was installed.
- Production hero and unrelated files remain unchanged. Other browser engines and the full application build remain outside this standalone prototype check.

- Local HTTP preview returns 200. The relative font URL also supports opening the HTML directly beside the existing assets directory.
- Chromium checks passed at 1440, 768 and 375px: four complete accessible example headings, 60 decorative caps, four original source links, loaded Inter, no page errors or horizontal overflow.
- Checked every cap against the measured glyph ink top. The maximum contact offset was 2.24px across the three widths, inside the 2.5px tolerance for intended slight overlap and raster rounding.
- Inspected desktop and mobile screenshots; corrected floating snow, clipped dusting and connected snow bridges across N/K/v.
- Formatted the two new files with the installed Prettier. Only the standalone prototype and this specification were added; existing application files and in-progress work remain untouched.
- Limits: static visual comparison only, tested in Chromium; no production integration, full application build, other browser engines or deployment.

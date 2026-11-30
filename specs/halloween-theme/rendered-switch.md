# Rendered switch pumpkin

Historical revision: `natural-refinement.md` supersedes the full-bleed sizing and original asset choice below. The current icon preserves a natural silhouette and transparent safety margins.

## Requirement

Replace the flat procedural pumpkin with a detailed, tactile pumpkin image: organic lobes, orange skin, dimensional carving and warm inner light. Preserve the 24x24 painted extent, track geometry and 1px interior clearance. Keep both switch states obvious and accessible.

## Plan

- Use `public/assets/img/halloween/switch-pumpkin.webp`, a transparent 96x96 thumbnail with surrounding empty margin removed and normalized to the existing square thumb. The short stem sits inside the shoulder notch, avoiding extra stem padding shrinking the body.
- In `PumpkinIcon`, keep the existing 24x24 SVG wrapper, class and aria-hidden attribute. Replace all paths/groups/rects with one SVG `image` referencing that asset, x/y0, width/height24, `data-testid="appearance-toggle-pumpkin-body"`. This avoids adding another component or dependency.
- In AppearanceToggle.module.css keep current track and thumb positioning. Add `.switch[aria-checked='false'] .pumpkin` filter `grayscale(0.85) brightness(0.72)`; `.pumpkin` transitions filter150ms ease-out, disabled in reduced-motion media query. Active icon keeps original rich orange. Preserve role, label, keyboard and cookie behavior.
- Verify actual icon at24px desktop/mobile, image alpha and file size, existing geometry and keyboard browser checks. No other component changes.

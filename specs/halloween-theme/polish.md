# Halloween visual corrections

## Requirements

1. The ghost's lantern must be clearly recognizable at the normal 50px mascot size.
2. The switch pumpkin's painted main body must sit 1px inside the track's inner edges across its short axis and at the active end. The SVG viewport is not the measurement boundary.
3. Both hero headings must retain identical position, size and wrapping when switching either way, on desktop and mobile. Preserve the approved Halloween composition as the common layout; this supersedes the earlier requirement to keep the old original-mode hero geometry.

## Implementation plan

- In Home.module.css promote all seasonal section geometry and mobile heading typography to shared rules. Keep the current Halloween layout precisely. In Home.tsx always render the art slot; render its image and home-halloween-art test ID only in Halloween. Hide the empty original slot with visibility:hidden, preserving its dimensions and margins. Render the original sparkle field independently. Remove the unused conditional section class. No transitions to disguise layout shifts.
- Keep existing switch track/thumb dimensions and travel. Replace the padded SVG body with a 24x24 painted body spanning x0..24 and y0..24, without outer stroke. Add appearance-toggle-pumpkin-body test ID to its path. Keep recognizable carved eyes/mouth. SVG overflow visible; any small stem must not clip against the track border (at most 1px above body). Track interior is 26px across; 24px body leaves 1px on each side.
- Replace the ghost's tiny decorative shapes with a handled lantern comprising a loop, dark frame, amber glass, flame and base. Total SVG bounds approximately x10.5..15.6, y8.8..15.2 (16x20px at the 50px ghost size). Add restrained static warm glow if useful. Keep it below the eyes and within the icon footprint. Keep existing body ref, tickle behavior and animation count; original appearance still hides it.
- Extend existing appearance-switch browser tests: at 320,390,1440px, wait for fonts with reduced motion, compare h2/h3 x/y/width/height before/after BOTH toggle directions within 0.5px. Check painted pumpkin body24x24 and actual interior cross-axis/active-end gaps1px within0.25px, in both appearances and orientations. Existing art/heading tests remain.
- Extend aside-ghost browser tests: at normal50px size lantern approximately16x20px, within mascot bounds, visible in Halloween and hidden in original; retain existing animation checks.

## Constraints and verification

Preserve all existing uncommitted work. No new dependencies, backend changes, image generation, commits or deployment. Strict types, concise intent comments, no linter disables or !important. Run typecheck, scoped lint, relevant existing unit/browser checks, production build, and inspect desktop/mobile plus enlarged icon screenshots. Existing global lint errors in the unrelated .playwright-mcp scratch directory remain out of scope.

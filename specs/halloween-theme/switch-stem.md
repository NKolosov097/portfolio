# Appearance switch pumpkin stem

## Requirements

- Retain the existing raster pumpkin and expose its natural stem about 3–5px above the desktop track and checked mobile track.
- Keep the pumpkin body inside the track cross axis, and keep mobile travel vertical.
- Preserve switch semantics, keyboard operation, theme persistence and reduced motion.
- Keep the stem clear of the globe and all clipping ancestors.

## Plan

The 96px asset has opaque bounds x=1..94, y=2..92; its stem occupies the top ~17px. Render it 24px wide and 30px high, offset 6px upward within the existing 24px SVG. The body stays in its thumb slot while the existing stem protrudes. Ancestors already allow overflow.

## Tasks

- [x] Adjust the SVG image geometry and document its intent.
- [x] Replace obsolete square-image assertions with geometry and painted-alpha checks at mobile and desktop widths in both appearances.
- [x] Run scoped lint and relevant browser checks without a production build.

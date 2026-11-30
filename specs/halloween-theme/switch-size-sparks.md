# Switch sizing and spark density

## Requirements and tasks

1. Make the switch pumpkin30x30px with margin-bottom:-6px. Keep its photographic asset, gamma correction, transparency, fallback and inactive treatment. Set SVG width/height30 and viewBox="0 0 30 30"; CSS .pumpkin width/height30px, flex-shrink:0, margin-bottom:-6px, existing overflow:visible. Set its image x=0,y=-6,width=30,height=30,preserveAspectRatio="xMidYMid meet". This enlarges uniformly without squeezing the image into the24px thumb; keep thumb and track dimensions unchanged. The requested margin/size supersede the prior exact3–5px stem projection target.
2. Desktop horizontal positions: checked thumb translateX(2px), unchecked translateX(28px), moving both endpoints inward by2px. Desktop travel is26px. Keep mobile explicit checked translateY(0) and unchecked translateY(32px), overriding desktop transforms; do not add a mobile horizontal offset.
3. Increase hero spark count from14 to18. Keep current spark styles, radius variation, brightness, rise, reveal and reduced motion. Append four tuples in the existing (x,y,drift,duration,delay) format: `(840,700,-28,11,-6)`, `(950,690,-20,12,-9)`, `(1160,705,24,10,-4)`, `(1310,695,30,13,-8)`. No new animation or randomness.

## Checks

Update focused switch geometry assertions for30px SVG/image, margin-bottom:-6px, unchanged aspect ratio, actual painted-alpha bounds and desktop26px travel; do not require enlarged art to fit inside the24px thumb. Verify checked/unchecked endpoints remain within the desktop track, and mobile positions/interaction remain unchanged. Update spark count to18; retain continuous coverage, zero-opacity reset and reduced-motion tests. Inspect native desktop/mobile screenshots for clipping/position and modestly fuller sparks. No source asset regeneration, hero geometry/glow changes, build or commit.

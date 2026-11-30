# Brighter details and sparks

## Requirements

Lighten the switch pumpkin's skin and the lantern/frame/internal glow. Remove hero smoke completely and replace it with restrained rising sparks behind the pumpkin. Preserve hero pumpkin registration, localized candle flicker, ground, reveal timing, responsive crop, image fallback behavior and reduced motion. No random API, worker, shader, new asset or dependency.

## Independent detail tasks

- Switch: native screenshot review showed brightness(1.4) still left skin nearly black while boosting the already bright eyes. Replace that uniform boost with an image-only SVG gamma filter: useId-scoped defs filter, x/y0%, width/height100%, colorInterpolationFilters=sRGB; feComponentTransfer contains feFuncR/G/B type=gamma amplitude1 exponent.65 offset0. Omit feFuncA so alpha remains unchanged. Apply the filter URL to the SVG image only. Remove base CSS brightness and restore unchecked grayscale(.85) brightness(.72). Gamma lifts shadows while keeping white highlights at1; preserve source asset, geometry, fallback and hero. Verify native24px skin readability after this correction.
- Lantern: change stable base image brightness(.8) to brightness(1.1), and clipped duplicate brightness(1.15) to brightness(1.3). Keep the current halo and flicker opacity values, registration, clip and AVIF/WebP loading. Verify warm flame and readable bronze at native50px.

## Hero implementation

Remove the smokeViolet, smokeAmber AND old embers image entries and their defs/readiness loading. Only three assets remain: ground, groundGlow and pumpkin. Remove all smoke groups, static smoke fallback, old embers image wrapper and corresponding CSS/keyframes. Keep old files on disk; only active references are removed.

Replace the former smoke group in the SAME location, after ground/glow and before pumpkin, with a sparks reveal group data-testid=halloween-sparks. Use the same staged reveal .55s ease-out .65s forwards. Inside it render14 SVG ellipse sparks, each in its own animated g with data-testid=halloween-spark. Individual ellipse rx1.3, ry3; every third ellipse rx1.7,ry4 for gentle variation. Alternate fills #ffd184 and #ff9b35. No blur, filter, glow sprite or line trail.

Use a small fixed tuple array (x,y,horizontal drift,duration seconds,negative delay seconds), mapped directly without per-frame state or random generation:

```text
820 690 -24 10 -2
855 715 -35 12 -7
890 670 -22 9 -5
930 700 -30 13 -10
970 720 -18 11 -4
1015 685 -12 8 -6
1060 710 10 12 -9
1100 695 18 10 -6
1140 720 22 14 -11
1180 675 28 9 -3
1220 705 35 11 -8
1260 690 25 13 -5
1290 715 32 10 -8
1330 675 18 12 -4
```

Ellipse cx/cy supply initial coordinates; g transform supplies motion. One CSS keyframe animation:0% opacity0 transform translate(0,0);15% opacity.8;65% opacity.65;100% opacity0 transform translate(var(--spark-drift),-440px). Duration/delay per tuple via inline standard animationDuration/animationDelay; one precisely typed custom property for drift. Infinite normal linear, gated by data-ready. No alternate direction. Negative delays establish visible particles at reveal; zero opacity hides each reset. Keep CSS minimal, no new component or helper abstraction.

Reduced motion: reveal group immediately visible when ready; disable spark animations, set opacity.55 and transform translate(0,-100px) for a quiet fixed composition. Existing candle/ground reduced-motion rules remain unchanged.

## Verification

Update focused Halloween tests: staged smoke assertions now address sparks; asset count becomes3; failed-decode case aborts groundGlow (a remaining asset) and still reaches readiness. Remove smoke-specific WebGL/phase/texture tests. Assert no smoke/embers image URLs in scene defs,14 sparks before the pumpkin in document order, visible spark coverage at sampled times across28s, rising transform and invisible reset with another spark still visible, and static reduced-motion state. Retain all candle/asset/cache/remount checks unrelated to smoke. Tests should use actual effect duration/delay and seek a positive local iteration to avoid the previously diagnosed negative-time issue.

Run scoped format/lint/style/type checks and affected appearance/ghost/Halloween browser tests. Inspect native desktop/mobile composition: no smoke haze, only small distinct sparks behind a steady pumpkin; switch skin and lantern frame brighter. No commits or production build in delegated tasks.

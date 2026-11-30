# Standalone pumpkin with localized candlelight

## Requirements

Use the supplied standalone transparent pumpkin, deliver it as AVIF, and animate only the light inside its carved eyes, nose and mouth. Keep the rind, stem, position and size steady after the existing reveal. Preserve the new continuous CSS smoke and all ground/ember behavior. No whole-shell opacity animation and no additional image-generation work.

Artwork direction: a standalone photoreal carved jack-o-lantern with textured dark-orange ribs, a long curved stem, angular glowing eyes, triangular nose and broad jagged grin, warm candlelit openings, subtle violet rim light, and a transparent background. Match the existing midnight-ember atmosphere without baking in smoke, ground or a rectangular backdrop.

## Asset and geometry

Final asset: [layer-pumpkin.avif](../../public/assets/img/halloween/layer-pumpkin.avif). The supplied source PNG was converted directly.

Verified metadata: 1254 x 1254 RGBA. Alpha >16 bounds: x49..1224, y70..1187. Convert without trimming/resizing/flattening to `public/assets/img/halloween/layer-pumpkin.avif`, AVIF quality85, effort6, chromaSubsampling4:4:4. Access existing sharp with `require(require.resolve('sharp', { paths: [require.resolve('next/package.json')] }))`; no dependency installation. Verify output metadata hasAlpha and decode to inspect alpha visually.

Replace the two pumpkin asset entries with one `pumpkin` entry. The pumpkin image definition alone has width/height1254, all atmosphere image definitions remain1536x1024. Both uses of the pumpkin must share an identical nested registration: existing outer `translate(250 110) scale(0.76)`, inner `translate(710 179.63) scale(0.51)`. This preserves square aspect and places visible bounds approximately735..1334,215..785 before the existing outer transform (the requested old bounds were735..1340,215..785). Do not stretch or include a background image.

## Markup and lighting plan

Keep `halloween-pumpkin` as the stable base/reveal group and `halloween-ignition` as the existing delayed reveal group. Base renders the full AVIF with brightness(.72), settled opacity1. Remove the old brightness(.88) rule shared with ignition so brightness is not accidentally compounded. Do not render a second full shell in ignition.

In defs add one instance-scoped clipPath, `clipPathUnits="userSpaceOnUse"`, containing the following four conservative polygons in ORIGINAL1254 image coordinates. In ignition put the matching registration transforms, then a clipped group, then `halloween-candle-light` containing a duplicate use of the same AVIF with brightness(1.12). The clipping group and the image must be inside the same original-image coordinate system; do not transform the clip separately.

```text
left eye:
351,597 486,718 368,735 336,725 323,705 319,675 323,640 334,613
right eye:
666,726 868,609 879,643 880,678 865,714 844,736 816,746 747,742
nose:
541,817 568,763 601,820
mouth:
260,820 284,828 310,870 330,890 347,887 370,864 418,878 444,914 466,940 488,937 513,900 553,902 615,900 643,937 655,949 668,944 712,891 750,886 776,877 796,909 817,907 854,865 913,840 947,819 925,866 897,901 866,927 816,951 802,968 782,981 754,959 708,980 695,1001 656,1010 609,1014 566,1011 529,1005 493,992 464,978 418,952 389,960 371,978 339,951 306,925 281,893
```

These polygons intentionally remain inside the luminous openings to avoid modulating the carved rind. Inspect alignment in a larger render; only adjust polygon vertices to follow the visible opening if a sharp overlay edge is visible. A smooth mask is unnecessary unless actual inspection shows an edge.

Replace the old candle animation with an irregular 4.9s linear infinite opacity envelope: 0%=.58, 7%=.76, 12%=.45, 18%=.69, 29%=.54, 34%=.82, 39%=.62, 53%=.73, 61%=.48, 67%=.71, 79%=.59, 88%=.78, 94%=.64, 100%=.58. It remains opacity-only, never transform/filter animation. Base image stays visible beneath the clipped overlay at every phase. Reduced motion disables animation and sets candle overlay opacity.65; all existing scene static-reveal behavior remains.

## Tests and review

Update all affected asset-count expectations from seven to six, and pumpkin filename expectations to the single AVIF. Keep failed-smoke decode, cached reveal, smoke continuity and geometry tests. Update candle opacity assertions for .45..82, and assert the candle use is under the opening clip while base shell computed opacity/transform stay constant after reveal at multiple flicker phases. Clip presence is now intentional: remove any old blanket no-clipPaths assertion, preserving no legacy-fire assertions.

Run scoped format/lint/style/type checks and focused Halloween Playwright cases. Visually inspect desktop/mobile: ground contact, square proportions, transparent edges, opening alignment, visible but restrained flicker, and a shell that never flickers. No build or commit in this task. Keep old image files unless the parent separately authorizes asset cleanup; only remove their active references.

## Completion

- [x] Converted supplied PNG directly to 291017-byte AVIF; decoded metadata confirms 1254 x 1254 and alpha.
- [x] Replaced active pumpkin layers with one square sprite and localized four-opening overlay.
- [x] Applied the irregular candle envelope and static reduced-motion opacity.
- [x] Updated asset, clip, shell-stability and candle assertions; existing smoke tests preserved.
- [x] Scoped ESLint, Stylelint and TypeScript checks passed; eight focused Chromium/Safari browser cases passed.
- [x] Inspected decoded alpha and enlarged scene; parent inspected desktop/mobile ground contact and proportions.

No production build or commit performed. Existing old assets remain on disk as requested.

# Photoreal Halloween details

## Requirements

Match the photographic hero's textured dark pumpkin and warm internal light. Replace the stylized vector switch face and vector lantern artwork while preserving switch accessibility/state, layout, mascot size, gentle lantern swing, localized light flicker and reduced motion. No change to hero or smoke.

## Switch implementation

Use the actual hero pumpkin artwork, not a new drawing or generation. Source `public/assets/img/halloween/layer-pumpkin.avif` is 1254 square RGBA; alpha >16 bounds x49..1224,y70..1187, and body begins approximately y320. Produce `switch-pumpkin.avif` by resizing uniformly to128x128 with existing Sharp, AVIF quality85, effort6, chromaSubsampling4:4:4. Preserve alpha and all transparent padding; no trim, crop, flatten, stretch, brightness adjustment or additional painted feature. A small sibling avoids decoding the large hero asset solely for the header.

Replace PumpkinIcon's vector children/gradients with one image in the existing24x24 SVG: href `/assets/img/halloween/switch-pumpkin.avif`, x=-2, y=-7, width=28, height=28, preserveAspectRatio="xMidYMid meet", data-testid="appearance-toggle-pumpkin-body". Remove useId if now unused. Keep SVG overflow:visible and all button/track/thumb dimensions and state transforms. The image is square and scales uniformly, retaining the hero's exact carving and stem shape. No separate vector stem or decorative outline.

With the current2px thumb offset from the track's outer edge, visible alpha spans approximately track x1.09..27.33, y-3.44..21.50. The body begins around track y2.14; only the natural stem projects about3.4px above the track. This fits the28px track cross-section while avoiding the old nonuniform24x30 stretch. The image element's full28px box is not its visible body bounds.

Replace vector geometry assertions with decoded raster-alpha bounds measured in canvas: verify square128x128 source, alpha present, preserved aspect ratio, actual alpha top3..5px above the checked track, and visible horizontal bounds within the28px track cross-section (allow1px edge tolerance after resampling). For desktop wide track check the thumb-sized left region; for mobile check the full track width. Preserve checked/unchecked position, keyboard, storage and reduced-motion assertions. No separate stem node assertion. Review actual24px rendering and3x screenshot; do not judge image style only at enlarged scale.

## Lantern

Use the supplied transparent photographic lantern: weathered bronze frame, warm amber glass, a small candle flame, curved handle and subtle violet rim light. Source metadata1122x1402 RGBA; alpha >16 bounds x99..1022,y30..1343. Convert uniformly with Sharp to height192 (computed width154) and save `public/assets/img/halloween/lantern.avif`, quality85, effort6, chromaSubsampling4:4:4. Preserve transparent padding and alpha. Do not commit the large source PNG or redraw the lantern.

Inside AnimatedGhost retain the existing outer lantern positioning group translate(1.2 1.1) scale(.9). Keep the swing wrapper/test ID, but set its pivot to12.15px 6.1px: the photographic handle is centered over its frame, unlike the offset handle in the previous drawing. Remove the obsolete vector roof, handle, glass, frame, flame, reflection and their metal/glass gradient definitions. Keep one existing radial halo behind the image at cx12.15 cy12.4 r3.6, with its current opacity animation. No new glow filter.

Define the image once with a useId-scoped id, width1122 height1402, preserveAspectRatio="xMidYMid meet", href lantern.avif. Within swing render a registration group `translate(8.006 5.8784) scale(0.007387)`. Its visible sprite bounds are approximately x8.737..15.556,y6.1..15.8 in ghost coordinates before the existing outer transform. The photographic visible height remains9.7 units, matching the previous lantern's height; its narrower body keeps its natural proportions. Do not force it into the old vector width.

In that registration group render a stable base use with brightness(.8), plus a duplicate brighter use inside one scoped userSpaceOnUse clipPath. Clip polygon in original1122x1402 coordinates: `370,610 445,575 560,560 690,578 778,610 778,1115 370,1115`. This stays within the central glass pane, including flame and candle, excluding bronze frame and handle. Place lanternLight class and aside-ghost-lantern-light test ID on the clipped duplicate wrapper; brighter use has brightness(1.15). Keep the current lantern-light opacity keyframes and reduced-motion behavior; only glass/flame pixels fluctuate. Base frame and handle remain steady within the swinging group. Keep pointer-events:none for the overlay.

Animation count becomes8 (five idle ghost animations, lantern swing, clipped light, halo), replacing9 from the obsolete full-pane overlay. Update the expected count with its explanatory comment. Retain actual swing/pivot, localized light, reduced-motion and original-appearance-hidden assertions. Update silhouette bounds to reflect the new naturally narrower body: approximately19.2px sprite width at50px ghost size, with existing halo giving about20.25px overall; expected lantern bounds18..22px wide and27..32px high, still inside ghost bounds. Assert one AVIF image definition, two uses, and a clip on the light overlay; no whole-raster opacity animation. Review native50px and3x crops for bronze texture, clear warm flame, no clipped handle and no large bright flat rectangle.

## Verification

### Image compatibility

The installed WebKit harness reports EncodingError for both hero and thumbnail AVIF while WebP decodes. Keep AVIF as the primary format, and also export `switch-pumpkin.webp` and `lantern.webp` from the same resized images with alpha, quality90. SVG errors can fire before hydration, so an onError handler alone is insufficient. Each component initializes source state to its constant AVIF URL and runs one mount effect: create an Image with that URL, call decode(), and on rejection set the WebP URL only while an active flag remains true. Cleanup clears that flag. Render the state URL on the SVG image; remove onError and never probe/retry the fallback. The lantern uses share this single image definition. Tests wait for the resolved href and decoded fallback pixels. A failed pre-hydration primary may be requested again by the mount probe; do not require exactly one primary network request. Verify no repeated fallback loop when both formats fail. Lantern DOM image bounds include transparent padding: measure decoded visible-alpha bounds through its SVG transform for silhouette assertions, not the full image box. Do not change the existing hero image behavior in this task.

Scoped ESLint/format/TypeScript and focused appearance-switch geometry/state tests on Chromium and WebKit desktop/mobile. Verify alpha and visually compare the header pumpkin against the actual hero. No commits, dependency additions, builds or smoke modifications.

## Saved artwork and converge review

Final assets: [switch-pumpkin.avif](../../public/assets/img/halloween/switch-pumpkin.avif), [switch-pumpkin.webp](../../public/assets/img/halloween/switch-pumpkin.webp), [lantern.avif](../../public/assets/img/halloween/lantern.avif), and [lantern.webp](../../public/assets/img/halloween/lantern.webp). The switch is a proportion-preserving thumbnail of the actual hero pumpkin.

Lantern artwork direction: a standalone photoreal weathered bronze candle lantern with amber glass, a small bright flame, curved carrying handle, subtle violet edge light and a transparent background, matching the hero pumpkin's dark photographic lighting. No flat vector frame, painted background or oversized glow.

Native-size and enlarged screenshot review accepted the photographic lantern and matching switch pumpkin. Read-only code review found the source-state decode fallback, cleanup guard, shared lantern image definition, localized glass clipping and uniform image registration consistent with this specification. Final focused test runs are still pending; no completed test outcome is claimed here.

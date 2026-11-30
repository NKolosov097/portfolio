# Fine web supporting the spider

## Final implementation refinements and verification

The implementation follows the topology and shared-contact design below with these verified refinements: the tiny canvas drawing helper lives alongside the web helpers; anchors snap to nearest opaque glyph pixels in the measured nonempty mask; the 19 rounded nodes are distinct at every checked heading size. Small coordinate lookups scan the 19 nodes rather than adding another cache.

Native-size visual review selected 0.65 CSS-pixel warm silver threads at alpha 0.55. Spring stiffness is 200, damping 13, neighbor coupling 40, with load target 0.72 times the maximum displacement (load capped at 1.5) and touchdown impulse three times the maximum displacement. The shared maximum remains 0.012em. Fixed anchors never move; both stance contacts and completed swing landings apply load. Integration uses substeps no longer than 8ms and caps frame time at 48ms.

An experimental 0.018em reserve blocked the third encounter at 320px; 0.012em passed twenty consecutive encounters at that width with 4097 off-glyph web contacts and zero unsupported contacts. Five-cycle checks at 320/390/1440 and explicit 48px also passed worst-case positive/negative web displacement checks without leg-reach failures. The web graph is reused across encounters.

All 43 geometry/web tests passed. Native desktop and mobile screenshots were inspected; browser drawing measurements showed local moving thread junctions alongside stationary anchors. The production build and TypeScript checks passed. Browser repetition, accessibility, reduced motion, layout and a long-running 320px regression are checked separately in the final verification record. No dependencies, commits or deployment were added.

## Requirements

The spider may plant feet in the spaces around K and o when a visible silk strand supports the contact. Add a sparse, fine, irregular web attached to the actual letter strokes. Loaded threads deflect with the planted foot and briefly twitch after release. The web is fixed across repeated encounters: no new strands appear beneath individual steps and no whole-web sine animation substitutes for contact response. Preserve the existing short route, continuous repeat, glyph-only hiding, heading geometry and accessibility. This supersedes the glyph-only footing requirement, while unsupported empty-space contacts remain invalid.

## Fixed topology

Add one pure `spiderWeb.ts` module with typed nodes, edges, spring state and helpers. Keep canvas drawing in the existing component. No dependency or general physics engine.

Build once per font/text/size mask, using the existing glyph bounds. Let `p,a,h,firstTop,secondLeft,secondRight,secondTop,secondBottom,stemCenterX` have their existing meanings; `ow=secondRight-secondLeft`, `oh=secondBottom-secondTop`. Six desired anchors, in perimeter order, are:

1. `(stemCenterX, firstTop + .10*h)`
2. `(p + .80*a, firstTop + .10*h)`
3. `(secondLeft + .50*ow, secondTop + .02*oh)`
4. `(secondRight - .02*em, secondTop + .50*oh)`
5. `(secondLeft + .40*ow, secondBottom - .02*em)`
6. `(stemCenterX, firstTop + .85*h)`

Snap each to the nearest existing safe interior glyph pixel in a radius of .15em; reject an unavailable anchor instead of attaching to whitespace. The hub is `(p + .90*a, firstTop + .45*h)`. For each anchor create an inner and outer node along its hub-to-anchor segment, with fractions `[.30,.37,.33,.40,.31,.36]` and `[.65,.71,.63,.69,.74,.66]` respectively. Round coordinates to CSS pixels; deduplicate coincident nodes. Connect hub -> inner -> outer -> anchor on each spoke, then connect neighboring inner nodes in a closed ring and neighboring outer nodes in a closed ring. This is at most 19 nodes and 30 short threads. Any node landing in actual glyph ink is fixed, like an anchor; other nodes are free. The unequal distances and ring fractions supply restrained irregularity without random topology.

Cache nodes/edges and their coordinate lookup with the mask. Repeated `buildScene` calls reuse this same graph and spring state. The web spans only the first two letters; do not create a full-heading mesh.

## Footing and reach

Extend `IGlyphMask` with optional `footholds?: readonly IPoint[]`. The planning mask copies the raw mask and supplies the graph's free nodes as these extra candidates. In `selectFootTarget`, leave the existing interior-glyph scan unchanged, then compare the extra points with the same hip-reach and squared nominal-distance rules. Contact-validity checks also accept exact extra-node coordinates. Preserve raw `isSolid` for ink measurements and occlusion; no public interior-mask helper or broad strand tolerance is needed. The endpoint must be on the rendered node itself. At least one planned stance contact must be a free node outside raw glyph ink; otherwise the feature is only a background ornament and fails acceptance.

Reserve the maximum web displacement in planning: use a copy of the existing rig with each bone shortened by half of `MAX_WEB_DISPLACEMENT = .012*em`. Keep hip offsets, nominal positions and groups unchanged. Generate/validate all scene transactions with this shorter planning rig; render with the original rig. The real leg then retains enough reach for a node displacement bounded by that amount. Seed from recorded contacts; do not reselect them with a different rig during playback or resting-frame creation.

## Local elastic response

Each free node stores only vertical displacement and velocity; fixed nodes always remain at zero. Obtain node load counts from the frame's stance feet by exact base-coordinate lookup. For each node use target displacement `.45*MAX_WEB_DISPLACEMENT * min(loadCount,2)`, and a damped spring `acceleration = 120*(target-offset) - 18*velocity`. On touchdown add a small positive velocity impulse `MAX_WEB_DISPLACEMENT*4`; release changes the target to zero. Integrate with bounded frame delta/substeps and clamp displacement to +/-MAX_WEB_DISPLACEMENT. This gives a local sag and short settling twitch; unloaded distant nodes do not oscillate. No ambient time-based motion.

Use the displaced node position for BOTH its connected thread endpoints and any foot mapped to that node. Map both plantedPoint and targetPoint before the existing swing interpolation, so liftoff/touchdown do not jump between displaced and undeformed coordinates. Glyph contacts do not move. Do not add spring motion to the body. During the final leg fold/unfold, reduce/restore load with its contact release rather than leaving a fully folded leg loading the web. Reduced motion renders a static web/resting pose with no spring or gait updates.

Draw threads approximately .45 CSS px, with subtle silver/warm gray alpha around .20-.30; tune only after native-size inspection. Draw the spider and apply existing glyph occlusion first, then draw the web using destination-over. Thus silk remains behind the spider and does not disappear when the spider hides. Use the same displaced graph throughout the frame. Existing visibility, reduced-motion and unmount gates stop spring updates together with the gait; resumed time must not inject a large spring impulse.

## Implementation and checks

1. Add the fixed graph, coordinate lookup, bounded local spring and shared displacement mapping in `spiderWeb.ts`; unit-check fixed anchors, connected edges, bounded relaxation and identical node/foot displacement.
2. Integrate optional footing and the shortened planning rig. Keep raw mask geometry unchanged. Verify actual-font complete routes and recurring seeds at 320/390/1440 plus explicit 48px; count off-glyph web-node contacts and require a nonzero result.
3. Render the fine web and contact-driven response. In sampled frames, every planted endpoint must be either inside actual DOM ink or exactly at the corresponding rendered displaced web node. Check swing handoffs and fixed glyph anchors.
4. Native-size capture must show local strand deflection when loaded, a short release twitch, unchanged distant threads, no foot/strand separation and no web regeneration between encounters. Check reduced motion, repeat and glyph occlusion. Run affected unit/browser tests, types and scoped lint/style/format checks.

If the authored topology provides no reachable free-node contacts or a valid complete route, return the concrete failed font/waypoint for adjustment. Do not invent per-step strands, permit arbitrary whitespace or silently accept a web the spider never uses.

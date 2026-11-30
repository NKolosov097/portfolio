# Hero cobwebs

> Withdrawn by `specs/halloween-theme/natural-refinement.md`. Kept as historical specification; the cobwebs and spider it describes were removed from the hero.

## Specification

In Halloween appearance only, add two realistic, restrained cobwebs attached within letters in the existing surname and profession. A natural-looking spider crawls on the surname web and behind actual heading glyphs. Preserve every heading string, translation, text selection, semantics, font, wrapping, and dimensions at 320, 390 and 1440px. Decoration must not intercept input or be announced. Reduced motion shows a stationary spider. The revised visual requirement permits SVG or JavaScript where CSS cannot deliver the quality: the regular gradient grid and flat circular spider are rejected. No dependency or configuration changes.

## Plan

Add `components/HalloweenWeb/HalloweenWeb.tsx` and its CSS module. Export a decorative component with `end?: boolean`, and export its CSS module for the heading anchors/glyph layer (or import that module directly in Home). Use inline `position:relative; isolation:isolate` anchors without altering display, sizing, whitespace or typography. Their real text children are positioned at z-index 1; the absolute, aria-hidden, pointer-events:none decoration is z-index 0. Do not give the glyph layer any background: solid text itself must occlude the moving spider while counters/gaps remain transparent.

For surname add anchor class to the existing lastName span, wrap existing lastNameHead/lastGlyph markup in a glyph span, insert HalloweenWeb only when isHalloween. Keep existing Sparkle unchanged. Profession stays exactly `Software Engineer`, with only Engineer wrapped in an inline anchor and glyph span. Render end web only in Halloween. Anchors/glyph wrappers exist in both themes to preserve geometry.

Replace both gradient webs with a hand-shaped SVG mesh, viewBox 0 0 100 64, width 1.25em, height .72em. Absolute top .23em; surname left .02em. The end web is mirrored at right .02em, top .4em, height .54em, fitting the lowercase er. Everything must stay within these boxes: no projection above surname or beyond Engineer. Clip spider and web to their decoration box with overflow:hidden. The real glyphs still sit above the entire mesh/spider.

Use six irregular bowed radial paths from an off-center hub (52,33) to anchors (8,10), (39,7), (86,12), (96,49), (48,59), (10,54). Three or four irregular scalloped cross-strands connect the spokes, never circles or a regular grid. Example outer loop: M8 10 Q31 21 39 7 Q56 26 86 12 Q68 38 96 49 Q65 43 48 59 Q46 42 10 54 Q31 34 8 10. Give each inner loop separately authored points, not scaled clones. Use thin non-scaling strokes, .45px main silk, muted warm gray at .23-.38 opacity; a few .3px brighter segments and one loose filament imply depth. Avoid strong glow or a shadow plate. A 7s very low-amplitude skew/rotation (less than .7deg) on the mesh suggests wind without visible detachment. No JavaScript animation loop.

Replace the spider spans with an SVG inside the existing first span wrapper, viewBox 0 0 64 64, total size .34em. Eight legs use three-segment bent paths with rounded joins, dark brown strokes and a faint fine highlight. Body is an elongated abdomen at (32,36), rx7 ry10; head at (32,23), rx4.5 ry5.5; two tiny palps optional. Radial gradients give a dark walnut body a restrained off-center copper highlight (no cartoon eyes). Each side has four legs starting near body y25/29/34/38, reaching knees around x13..18 or mirrored, then outward tips at y7/20/45/58; avoid the previous horizontal fan shape. Animate alternate legs at .8s with ±4deg around their body attachment, opposing half-cycle phase.

Spider wrapper follows an 18s loop wholly within mesh box: 0/8% translate(.43em,.04em) rotate(145deg); 32/40% translate(.15em,.22em) rotate(225deg), hiding abdomen behind K joint; 60/68% translate(.73em,.30em) rotate(100deg), showing through o counter; 92/100% return to start. Tune after native screenshot review if a waypoint misses its glyph. Transform-only movement, no opacity hiding. Reduced motion removes mesh, crawl and gait animation; spider rests within the web.

## Tasks and checks

1. Implement component, CSS, and exact Home integration only. No Home.module.css or HalloweenArt edits.
2. Add isolated `e2e/halloween-web.spec.ts` using existing appearance switch patterns: exactly two decorations Halloween only, exact semantic heading strings, transparent glyph layer above decoration, aria-hidden and pointer-events:none, no running web/spider animations with reduced motion. Existing appearance-switch tests cover rects at 320/390/1440.
3. Review CSS stacking and screenshots at native desktop/mobile size; sample spider animation frames to confirm glyph-only occlusion.
4. Run targeted checks; root runs shared build and final checks. No dependency, commit or deployment.

## Convergence

Native 1440/390/320 screenshots show contained threads; the 6500ms crawl frame conceals the abdomen behind the K joint, and the 11200ms frame reveals it in the o counter. Silk is tuned to .55px/.45 opacity, with .35px/.55 highlights; spider legs use .9px dark outlines and .35px copper highlights. The end mesh is lowered to lowercase x-height. Seven focused checks cover visibility, semantics, layering, full-subtree reduced motion, SVG geometry, and containment.

Final wind refinement replaces rigid mesh transforms: three cross-strands independently animate CSS `d` control points by 1-2 SVG units over 6.7-9.2s. Endpoints and radial anchors remain fixed. WebKit lacks CSS `d`, so unsupported browsers mount native SVG SMIL `animate attributeName="d"` children with identical authored shape values. A single effect checks CSS.supports and subscribes to prefers-reduced-motion; fallback children are removed when reduced motion is enabled, including live preference changes. Supported engines retain CSS only. SMIL full-cycle durations are 16s/13.4s/18.4s with matching ease-in-out and fixed anchors. No JavaScript frame loop or animation framework. Tests verify actual WebKit curve changes and static geometry after live reduced-motion switching. Build and combined scene review remain coordinated with the other hero changes.

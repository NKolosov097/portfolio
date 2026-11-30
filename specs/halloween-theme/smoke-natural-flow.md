> Superseded by [Continuous CSS smoke](smoke-seamless.md). Historical implementation and verification below are retained.

﻿# Natural smoke flow specification and implementation plan

## Goal and diagnosis

Current smoke is a static distortion carried by affine picture transforms. All heights move together. Replace smoke motion only with spatially varying flow: anchored emission at the bottom, rising/curling/spreading upper filaments, continuous atmosphere. Preserve every pumpkin, ground, ember, heading, crop, readiness and 1.2s reveal behavior. A separate agent added brightness(.88) on pumpkinUnlit/ignition; preserve it and all candle styles.

## Decision

Use one small native WebGL1 canvas with existing two alpha textures. No library, new asset or video. CSS masks/extra bands still create rigid cutouts; a full simulation is unnecessary. A fragment shader can deform different texture positions independently with minimal CPU work. Keep static SVG smoke for reduced motion, unavailable WebGL, shader failure and context loss. Never animate the entire smoke image transform on fallback.

## Files/tasks

1. Create SmokeFlow.tsx beside HalloweenArt.tsx, isolated typed renderer. Modify HalloweenArt.tsx smoke markup/decoded-image state only. Update smoke selectors in module.css, delete obsolete smoke affine/trig keyframes/filter. Preserve ember animation, pumpkin selectors/keyframes, timing/crop.
2. Update e2e/halloween-motion.spec.ts: preserve reveal/cache/error/assets and pumpkin assertions; replace obsolete smoke affine/family assertions with real canvas-pixel motion and static fallback/reduced checks. No tests for implementation trivia. Do not alter other specs.
3. Run focused lint/style/tsc; inspect desktop/mobile real-time sequences and source-anchoring; no production build or commits.

## Exact integration

Existing loader already decodes every asset. Retain settled-error semantics and unmount active flag, but hold successful decoded HTMLImageElements in state (Partial<Record<AssetKey,HTMLImageElement>> | null) instead of boolean ready. ready is state!==null. Promise map returns [key,image] only on success; failures omitted. Pass violet and amber images to SmokeFlow when ready; no second loader/probes. All seven defs stay for assets and fallback.
Smoke parent still same reveal group. Steady haze stays at its existing .14 opacity/registration (remove static filter). Two fallback registered images at existing violet translate(200 170) scale(.8 .48), opacity .3 and amber translate(150 180) scale(.8 .5), opacity .26. Give fallback wrapper data-testid halloween-smoke-fallback. No whole-image transforms/keyframes on it. Render SmokeFlow in foreignObject x0 y0 width1536 height1024 at same smoke z-order, before unchanged embers. Canvas 768x512 CSS width/height100%, transparent, pointer-events:none; data-testid halloween-smoke-flow. Haze remains under fallback/canvas. Hide fallback only after first successful draw via onActiveChange callback; restore for reduced motion/context loss/setup failure. State updates only for active transitions, never frames. SmokeFlow may manage fallback and canvas together if that reduces integration complexity, but preserve test IDs.

## Shader, exact initial art direction

WebGL1 one quad and two image samplers. Vertex shader supplies scene uv with y downward. No upload flip; DOM image first row corresponds to texture v0. Use straight alpha texture upload (UNPACK_PREMULTIPLY_ALPHA_WEBGL false), shader builds premultiplied output, context premultipliedAlpha true; transparent clear. CLAMP_TO_EDGE, LINEAR; no mipmaps (NPOT images).
Map scene pixel coordinates to violet source uv ((pixel-vec2(200,170))/vec2(1228.8,491.52)) and amber ((pixel-vec2(150,180))/vec2(1228.8,512)). Discard sample outside0..1 rather than clamped colored edge. For each source compute h=smoothstep(0.,.72,max(0.,.86-uv.y)). Thus bottom14% stays exactly stationary. Four overlapping cohorts: two per texture, phases fract(t/9.+.17) and plus.5 for violet; fract(t/13.+.51) and plus.5 amber. Weight sin(pi*phase)^2: pair weights sum1, zero at reset. Each cohort sample coordinates q=uv; q.y += phase*.20*h (source downward sample = apparent upward emission); q.x=.5+(q.x-.5)/(1.+phase*.14*h). Add spatial curl q.x += h*(.032*sin(uv.y*18.+t*1.2+uv.x*5.+seed)+.014*sin(uv.y*33.+t*.7-uv.x*11.+seed)); q.y += .015*h*sin(uv.x*14.-uv.y*9.-t\*.8+seed). Seed0 for violet,2.4 amber. Sample texture, premultiply RGB by alpha, scale weighted alpha/RGB by .45 violet/.39 amber (old pairs average near this); compose premultiplied over. No periodic whole-frame fades or rigid transform. Lower emission stable; flow varies in x and y; differing periods avoid obvious global loop. Haze .14 remains static floor. Canvas fallback shown if neither image available; missing one texture upload a transparent1px pixel and render the other.

## Renderer lifecycle

One effect for setup/cleanup; native WebGL context with alpha true, antialias false, depth/stencil false, preserveDrawingBuffer false. Fixed buffer768x512 (smoke soft) and draw cap30fps using rAF timestamp delta; time elapsed animation clock, no React per frame. Draw initial still frame then mark active. requestAnimationFrame loop only when document visible, component intersects viewport, and matchMedia prefers-reduced-motion is false. Use one IntersectionObserver and media/visibility listeners; on live reduced motion cancel RAF and restore static fallback; on reenable restart at current elapsed time, no blank. No context creation for initial reduce until it changes is ideal; minimal effect that checks and sets up on mediachange acceptable. Context loss: preventDefault, cancel loop, mark inactive; remain fallback until remount (no restoration machinery needed). Clean listeners/observer/rAF and delete owned shaders/program/textures/buffer on cleanup; async no work after unmount. Shader compile/link/context creation failure silently fallback; never throw render or leave empty. No debug attributes updated per frame and no time-control production APIs. Add concise intent comments above functions/effects per project rules. Strict typing, no any. Avoid abstractions/options beyond renderer needs.

## Verification plan

Tests must assert actual pixels, not just uniform time: capture canvas via WebGL readPixels synchronously immediately after a manually driven rAF/frame where possible, or element screenshots; compare top and bottom motion. Prefer Playwright clock to advance animation deterministically and intercept requestAnimationFrame with readPixels in the same callback if needed (drawing buffer need not persist). A source anchor test can inspect a small low-height rendered region with nonzero alpha and upper rendered region, verify lower stable while upper changes. Choose region from observed texture; do not impose invented empty regions. Test WebGL unavailable via init script wrapping canvas.getContext only for webgl; SVG fallback visible, no blank. Test context loss using WEBGL_lose_context if available. Test live reduce -> static/no ongoing draw -> motion resumed and cached toggle unmount no errors. Keep seven asset test and failed-smoke readiness. Existing candle tests remain opacity only/no transform but darkening agent may change intensity range later, coordinate parent. Original stage seek only drives CSS, not shader; that is correct.

## References

https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/texImage2D
https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextlost_event
https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_lose_context

## Review limits

No claim of physically simulated fluids or tested physical-device frame rate. Native desktop/mobile browser visual motion must be reviewed before freeze. Production build is root-owned.

## Final verification — 2026-10-27

Production build passed. All 172 appearance-switch, ghost and Halloween-motion checks passed across desktop/mobile Chromium and WebKit in 3 minutes, with no skips. Scoped ESLint, Stylelint and TypeScript passed. Desktop/mobile temporal images were inspected; real nonempty lower smoke pixels remain anchored while upper pixels evolve. Local production preview refreshed at localhost:3100. Physical-device GPU performance and Firefox were not checked (the installed Firefox harness previously failed before page creation).

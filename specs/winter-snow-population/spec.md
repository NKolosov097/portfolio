# Gradual snow population

## Intent and cause

Snow must not disappear in the middle of the field when its performance budget changes. The current controller calls `refitSparkleParticles`, which truncates the live array on a lower budget and creates a whole batch on a higher budget. Adaptive static mode also relocates existing particles. These operations break visual continuity.

## Required behavior

- Animated snow starts with at most the existing minimum population (30), bounded by the viewport/tier target.
- Increase density only after a completed healthy performance window. Each healthy window permits at most five additional particles, introduced individually no faster than one every 200 ms of active animation time. New particles enter from completely above the field, including their rendered support; no in-place spawning or catch-up burst after inactivity.
- An intermediate or bad window stops further population growth. Existing governor quality, cadence, worker-only behavior and Santa admission remain in effect.
- When a tier or viewport requires fewer particles, preserve all existing visible particles and their normal movement. Remove surplus particles only after their entire rendered support has left the field; do not wrap those particles back into view. The retained population continues normally after the target is reached. Do not accelerate or fade particles to meet a population target.
- Particle bounds must conservatively include sprite padding/glow, arbitrary rotation, maximum pointer size boost and displacement. The same safe margin must prevent wrapping before the whole glyph leaves.
- Adaptive static mode freezes the existing snow population in place. It does not truncate, reseed, move particles above/below the viewport, or finish entrance fades abruptly. A frozen population may remain above its desired count because it no longer consumes an animation loop. Initial static fallback remains visible and bounded to 30 particles.
- Resizing scales the existing composition but does not immediately trim or bulk-fill snow. Pausing, resizing and tier changes discard unused growth allowance and elapsed spawn credit. Leaving layers do not grow.
- Rebuilding a quality-tier surface must leave it repainted in the same synchronous operation, preventing a blank canvas between frames.

This refines the earlier winter budget's particle ceilings into desired population counts during graceful retirement. The existing bounds on resolution and cadence remain immediate. Normal appearance transitions, reduced-motion surface replacement and genuine worker/context failure retain their established lifecycle policies. Original non-snow sparkles retain their established population behavior.

## Acceptance

Deterministic checks cover small startup, growth only with healthy evidence, bounded staggered offscreen births, no accumulated growth after pause/resize, identity and position continuity on budget reductions, fully offscreen retirement on each relevant edge with padded/boosted glyphs, normal-speed motion, no regrowth while leaving, static freeze without reseeding/truncation, and unchanged non-snow behavior. Run the related snow/Home suites, strict types, scoped formatting/lint and an isolated production worker smoke check. Preserve user edits and verify exact delivered source hashes.

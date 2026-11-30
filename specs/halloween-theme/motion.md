# Halloween hero motion

## Requirements

- Use seven independent photoreal assets, not clipped copies of the flattened scene.
- From decoded readiness: ground 0-350ms, unlit pumpkin 150-650ms, ignition 450-850ms, smoke/embers 650-1200ms. Complete composition at 1200ms.
- Keep the shell stationary, with no flame shapes moving inside it. The lit pumpkin's interior candlelight only breathes opacity, never moves, scales or reshapes. Smoke rises, deforms and replenishes continuously, without travelling back downward and without ever fully disappearing.
- Preserve the 70% desktop / 85% mobile cover crop, heading geometry, original appearance and sparkle behavior.
- Reduced motion shows a complete still composition. Decode failures settle readiness; cached toggles replay cleanly without stale callbacks.

## Plan

Seven 1536x1024 WebP assets in `public/assets/img/halloween/`. All except the ground retain transparent alpha. Each is declared once in SVG definitions with a scoped ID.

| Asset                              | Art direction / final prompt summary                                                                                                                     |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layer-ground.webp`                | Preserve wet earth and autumn leaves; remove pumpkin, smoke, embers and emitted light. Reconstruct empty ground with muted moonlight.                    |
| `layer-pumpkin-natural-unlit.webp` | Isolate the carved pumpkin and curved stem on alpha with soft natural skin. Preserve texture and angle; darken its cavities and remove all surroundings. |
| `layer-pumpkin-natural-lit.webp`   | Preserve the unlit sprite's silhouette and registration; illuminate its carved cavities with diffuse candlelight. No flame tongues.                      |
| `layer-smoke-violet.webp`          | Translucent violet/amber volumetric curls with irregular fine tendrils and feathered transparent edges.                                                  |
| `layer-smoke-amber.webp`           | A differently shaped narrow amber/plum plume splitting into sparse turbulent wisps.                                                                      |
| `layer-ground-glow.webp`           | A separate shallow amber reflection pool with wet-earth glints and soft falloff. No pumpkin or ground base.                                              |
| `layer-embers.webp`                | Sparse tiny amber sparks with varied intensity and short streaks, without smoke or objects.                                                              |

The ground is slightly dimmed; separate amber bounce restores warm contact illumination. Both pumpkin states share `translate(250 110) scale(.76)`. No masks, clips or geometry animation of any kind act on either pumpkin sprite or its carved openings. The lit sprite is wrapped in a single `candleLight` group whose only animated property is opacity, drifting gently between .96 and 1 over 5.7s with irregular in-between points.

Two different smoke textures receive a cached SVG distortion before moving. Each texture is instantiated twice, staggered half a cycle apart, so the atmosphere never empties out between a departing copy and its replacement: violet runs 7.7s with offsets of -2.1s and -5.95s, amber runs 11.3s with offsets of -7.4s and -13.05s. A single steady wide haze copy (built from the violet texture) sits beneath the four moving copies at a fixed, non-animated opacity of .14, guaranteeing a baseline atmosphere is always present. Ordinary CSS animations rise, expand and shear, fading out at both ends with a positive middle, never reversing or alternating. Nested trigonometric sway combines unequal periods when supported; ordinary motion remains active without it. Embers use their own upward fade cycle. No JavaScript animation loop or animated turbulence calculation is required.

Native image decoding gates the reveal. All seven promises settle, including failures; an effect cleanup flag prevents updates after unmount. The original flattened bitmap is not referenced by the component.

## Tasks and validation

1. Composite seven assets without changing the outer hero footprint.
2. Apply the 1200ms reveal, opacity-only candlelight, a continuous paired smoke atmosphere, ember emission and reduced-motion state.
3. Check distinct asset URLs (no legacy fire or ember URLs), exact staged timing, ongoing motion, fallback, repeated cached toggles, a failed asset and reduced motion.
4. Inspect desktop/mobile composition and multiple motion frames — including a dense set of phase samples confirming the smoke atmosphere never drops below a visible floor — then run type, lint, style and browser checks. In WebKit, wait for computed styles to reflect the ready attribute before asserting painted state.

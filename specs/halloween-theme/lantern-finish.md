# Lantern finish

## Requirements

Keep the Halloween lantern attached to the ghost's hand and readable at 50px mascot size. Add a soft warm glow and a restrained ±3-degree swing around its handle over 4.6 seconds. Preserve tickling, button accessibility, original appearance hiding, and static reduced motion.

## Plan and tasks

- [x] Keep the existing positioning group; animate a nested SVG group around the handle suspension point.
- [x] Soften and modestly brighten the existing halo without enlarging the lantern.
- [x] Update animation expectations and verify swing, reduced motion, hiding, and existing tickle behavior.

Scope: AnimatedGhost.tsx, AnimatedGhost.module.css, and e2e/aside-ghost.spec.ts. The AsideContent caller and sizing API stay compatible; no fixtures, exports, dependencies, or configuration changes are needed.

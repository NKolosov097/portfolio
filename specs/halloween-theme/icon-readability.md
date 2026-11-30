# Halloween icon readability

## Requirements

- Replace the circular switch body with a visibly lobed pumpkin silhouette, a recessed stem notch, ribs and carved face. Keep the painted body bounds 24x24 and current track geometry / 1px interior bounding-box clearance. A bounding box alone is not sufficient visual acceptance: inspect at native size.
- Enlarge the ghost lantern to a visible lantern approximately 25x32px at the 50px mascot size, with conservative SVG group bounds up to 35px high (the stroked handle arc widens the group's bounding box beyond the visible glyph). It must read as a lantern through its arched handle, broad cap, two side rails, bright glass, flame and broad base. Preserve ghost eyes, existing interaction, animation count and original-mode hiding.

## Plan and tasks

1. Edit only PumpkinIcon in src/layout/Header/components/AppearanceToggle/AppearanceToggle.tsx. Remove duplicate comment and hidden rib stroke before the opaque body. Use a lobed path whose actual extrema are x0,24 and y0,24 (control points alone do not imply extrema), inward dips at top/bottom center, stem in top notch, darker curved ribs over body and legible triangular eyes / jagged grin. Preserve data-testid on the body path and currentColor theme handling.
2. Edit only lantern markup in src/layout/Aside/components/AnimatedGhost/AnimatedGhost.tsx. Occupy x8..16 and y5.7..16 in its existing 16x16 viewBox: handle centered near x13.3 from y5.7 to9, broad roof around y8.5..10, glass chamber x9..15.3 y10..14.8, base down to16. A bright amber outline/frame must contrast the dark site; dark bronze inner frame and luminous pale amber glass/flame. Avoid a near-black outline that disappears. Eyes at (7,7) and (11,7) remain unobscured. Keep glow inside specified bounds, no new animation.
3. In e2e/aside-ghost.spec.ts update only lantern dimensions to width24..26 and height30..35 (conservative SVG group bounds); keep atomic bounds read, containment and original-mode hiding assertions. No edits to e2e/appearance-switch.spec.ts (separate motion task owns coordination).
4. Format edited files, scoped lint, verify actual pumpkin bounds and native-size screenshots, then browser regression tests with motion task. No new dependencies, commits or deployment.

## Scope / risks

Only header icon and aside mascot visuals plus corresponding bounds expectation. The body overlaps the ghost's lower right deliberately; it must not obscure eyes or leak outside the 50px icon. Existing user changes remain intact. No changes to persistence, labels, interactions or responsive placement.

## User revision

Lantern scaled down 90% via `transform="translate(1.2 1.1) scale(0.9)"` on the lantern group, visible glyph now roughly 22.5x29px, conservative SVG group bounds up to 31px high. Updated e2e bounds to width 21.5..23.5 and height 27..32.

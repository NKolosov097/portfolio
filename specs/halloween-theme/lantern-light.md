# Lantern light refinement

## Requirements

- Add warm, gentle, irregular continuous candlelight flicker inside the Halloween ghost lantern.
- Only light intensity changes; frame, handle, shape and size stay fixed. Original appearance hides the lantern as before. Reduced-motion disables flicker.
- Preserve ghost tickle behavior, keyboard access and all idle motion.

## Plan and exact tasks

1. AnimatedGhost.tsx: replace obsolete static-lantern comment. Add class lanternHalo to the existing halo circle. Add class lanternLight and data-testid aside-ghost-lantern-light to the existing bright flame path. Add a second existing-glass-sized rect immediately after the glass rect, x=9 y=10 width=6.3 height=4.8 rx=.4, fill=#ffe3a0, class lanternLight, pointerEvents=none; this is a brightness overlay behind frame bars. It shares light timing. Do not move or resize anything.
2. AnimatedGhost.module.css: lanternLight opacity animation lantern-candle 3.7s ease-in-out infinite with keyframes 0/100=.82, 13=1, 29=.72, 37=.91, 61=.78, 79=.96, 91=.8; lanternHalo opacity animation lantern-halo 3.7s same timing, values .14,.23,.11,.19,.13,.21,.14. No transform/filter animation. Reduced-motion animation none on both classes (steady default opacity .9 for light, .18 halo). Scope animations under html[data-appearance=halloween] so original theme has no invisible light animations.
3. e2e/aside-ghost.spec.ts: existing idle animation count expects five; update total expectation to eight for Halloween (two light elements and halo), preserve original theme expectation if needed. Add test checking flame animation is infinite, opacity changes at controlled sampled times, transform none; reduced-motion has no light animation and stable opacity. Reuse revealAside; avoid sleep tests. Keep existing ghost checks. Add concise intent comments above any new helper functions.
4. Format only touched files; lint and run focused ghost tests. No unrelated edits, no production build, no git operations.

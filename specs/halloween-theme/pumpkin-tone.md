# Hero pumpkin tone

## Specification

Darken only the hero pumpkin slightly, approximately 10-15%, retaining readable interior light. Keep the theme switch, artwork geometry, scene timing, and opacity-only candle flicker unchanged.

## Plan and task

Add one grouped CSS rule for `.pumpkinUnlit, .ignition` in `HalloweenArt.module.css`: `filter: brightness(0.88)`. The two groups are independent hero layers, so each receives the same 12% tone adjustment without compounding. Add a concise comment explaining the restrained tone and retained candle contrast. Do not alter the existing unlit image filter, candle keyframes, other scene selectors, assets, or component markup.

## Verification

Inspect native desktop (1440px) and mobile (390px) screenshots after the scene is ready. Confirm computed brightness is 0.88 on both hero groups, the interior remains visibly luminous, and the switch is unaffected. Run the CSS linter. No build is needed for this isolated visual adjustment; combined build remains coordinated separately.

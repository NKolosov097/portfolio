# Winter scenes implementation plan

**Goal:** Integrate the two approved decorative scenes without disturbing the portfolio content.

**Spec:** [spec.md](spec.md)

**Approach:** Two section-local React SVG components and CSS modules, following the existing SVG decoration patterns. Use `useId` for SVG paint-server IDs. Condition rendering on the existing appearance context. No shared abstraction is needed for two different drawings.

## Execution

- Tree ownership: `src/home-sections/Home/components/WinterTree/`, `Home.tsx`, `Home.module.css`.
- Snowman ownership: `src/home-sections/Contact/components/WinterSnowman/`, `Contact.tsx`, `Contact.module.css`.
- Each implementer writes its own task checklist and verification notes under this specification directory. Do not edit the other implementer's files.
- Work in the current checkout: the running preview and extensive existing uncommitted seasonal work are the required baseline, and this checkout is outside the configured worktree zone. Do not copy or reset that baseline.
- Integration review covers browser interaction, cross-scene visual consistency, layout checks and final convergence. Reuse the existing local preview.

## Tree task

1. Read the spec and current Home component/styles and locate its callers.
2. Create `WinterTree.tsx` and `WinterTree.module.css`: static, detailed but economical SVG with irregular layered branch silhouettes, snowy edges, soft gradients, sparse white lights and grounded snow. Export a no-props `WinterTree` component, root `data-testid="winter-tree"`.
3. Integrate immediately after the profession. A desktop absolute placement is allowed only where there is guaranteed room; use in-flow placement at narrower widths. Scope all layout changes to winter so original appearance remains unchanged. Preserve existing heading/SnowText markup.
4. Run focused format/style checks and self-review. Report geometry concerns for the root browser check.

## Snowman task

1. Read the spec and current Contact/form boundary and locate Contact callers.
2. Create `WinterSnowman.tsx` and `WinterSnowman.module.css`: static, softly shaded SVG with a restrained friendly expression and snow base. Export a no-props `WinterSnowman` component, root `data-testid="winter-snowman"`.
3. Read `AppearanceContext` in Contact and render the component only for `EAppearance.winter`, after `<Form />`. Keep the scene entirely in normal flow, right aligned, with at least 24 px separation from the form; no form edits.
4. Run focused format/style checks and self-review. Report any remaining limitations.

## Review focus

- Long translated headings cannot collide with the tree at desktop breakpoints.
- At 320 px the mobile scene stays within the content width.
- Added form messages push the snowman down without overlaps.
- Original appearance removes both the artwork and its spacing.
- SVG IDs remain unique and decorations introduce no tab stops or animation.

## Progress

- Both scenes implemented and reviewed. See [validation.md](validation.md) for acceptance results and the existing 320 px layout limitation.
- Snowball interaction and tree depth refinement completed under [interaction-and-depth.md](interaction-and-depth.md). See [interaction-validation.md](interaction-validation.md) for the follow-up verification.
- Tree contour cleanup, glowing lights, hopping gifts and the articulated snow scoop completed under [lights-gifts-and-scoop.md](lights-gifts-and-scoop.md). See [lights-gifts-scoop-validation.md](lights-gifts-scoop-validation.md) for that iteration's acceptance checks.
- Random gift actions and natural garland spans are specified in [random-gifts-garland.md](random-gifts-garland.md), with acceptance evidence in [random-gifts-garland-validation.md](random-gifts-garland-validation.md).

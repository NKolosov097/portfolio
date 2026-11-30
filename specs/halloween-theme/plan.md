# Halloween appearance implementation plan

**Goal:** Implement the approved Midnight Ember appearance and reversible responsive switch.

**Architecture:** Keep Gravity UI dark; own an independent typed appearance in the existing theme provider. Resolve an allowlisted cookie on the server and apply an HTML data attribute on the first render. Render an optimized decorative image only for Halloween; retain the original sparkle pipeline unchanged.

**Spec:** `specs/halloween-theme/spec.md`

The tasks and verification below record the initial implementation. Subsequent approved visual revisions are specified in `polish.md`, `icon-readability.md`, `rendered-switch.md`, and `motion.md`. The latest `natural-refinement.md` supersedes earlier full-bleed icon, moving flame and web requirements; `web.md` is withdrawn historical material.

## Previous revision verification

The final production build passed. All 128 targeted browser scenarios passed across desktop/mobile Chromium and WebKit; after the final aperture-edge and smoke-filter caching correction, all 28 motion scenarios passed again. TypeScript, scoped lint, CSS lint, formatting and whitespace checks passed. Final desktop/mobile scenes and native icon crops were inspected. Heading geometry and switch clearance remained stable. Firefox could not create a page in the installed Playwright environment, and physical-device performance was not verified. No dependencies, commits or deployment were added.

## Tasks

- [x] Add `original | halloween` type, cookie key and strict resolver in `src/constants/theme.constants.ts`; unit-test valid, missing and invalid inputs. Default Halloween.
- [x] Read appearance cookie in `src/app/layout.tsx`, emit `data-appearance`, and forward initial appearance through `src/providers/Providers.tsx` to `Theme.provider.tsx`. Context toggle synchronously changes state, HTML attribute and one-year Path=/ SameSite=Lax cookie. Do not introduce localStorage or refresh the router.
- [x] Add `src/layout/Header/components/AppearanceToggle/` with component and CSS. Use an accessible switch button, localized name, visible focus and decorative pumpkin SVG. Desktop horizontal; mobile vertical in a 44px-wide column below the globe. Preserve tab scrolling and reserve the actual control height so content cannot overlap.
- [x] Add generated artwork at `public/assets/img/halloween/midnight-ember.webp`. Render it decoratively via next/image in Home only for Halloween; original mode keeps the existing sparkle field. Desktop artwork upper/right and live headings below; mobile artwork above centered headings, clamp typography to fit 320px. Fade image edges. No new animation engine.
- [x] Scope seasonal overrides in `src/styles/globals.css` to HTML and body, which both define color variables. Use near-black, amber and restrained lavender; preserve semantic colors and existing original rules.
- [x] Add tiny decorative lantern to AnimatedGhost, hidden in original appearance; preserve all refs, selectors and tickle behavior.
- [x] Add browser tests for switching, cookies, reload/routes, keyboard, original restoration and mobile geometry. Explicitly opt existing sparkle tests into original appearance. Check README for appearance/testing changes.
- [x] Run focused tests, `pnpm check-types`, `pnpm lint`, production build, and browser visual checks for desktop/mobile and EN/RU. Inspect final diff and review against the spec.

## Constraints and review focus

Strict types, one-line intent comments above functions, no !important or linter disables, no new dependencies. Preserve existing uncommitted files. Do not commit or publish. Check hydration agreement, 320px overflow, switch/globe/tab bounds, reduced motion, article route persistence and correct image cleanup when switching off.

## Execution notes

Worktree creation was denied by repository metadata permissions; execute in the current non-main working folder without changing existing user edits. The revised design and implementation were explicitly authorized together. SDD applies; artificial failing tests are not required.

## Verification outcome

- TypeScript and production build passed.
- 71 focused unit/DOM tests passed.
- 104 browser scenarios covered desktop/mobile Chromium and WebKit. The initial run passed 84; all 20 failures passed after correcting two test assumptions (scoping hero headings and selecting original appearance for original-color assertions).
- CSS lint and Markdown formatting passed. Application lint has no errors when excluding the pre-existing `.playwright-mcp` scratch directory; the full lint command remains blocked by two unresolved imports in that directory. Two existing MobileAside hook warnings remain unchanged.
- Desktop and mobile screenshots were reviewed, including 320px Russian and original appearance. The Halloween mobile text uses a bounded four-line composition; its vertical switch sits below the language globe.
- The native button uses switch semantics because this specialized visual control needs a precise track layout. The artwork supplies static haze and embers; no new animation engine was added.
- No commit, push, deployment or dependency change was performed.

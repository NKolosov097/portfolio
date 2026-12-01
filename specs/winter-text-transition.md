# Appearance text color transition

## Specification

- Switching winter to original or original to winter interpolates theme-dependent text colors over 300ms, without an abrupt jump.
- Cover hero and section headings, accent text, navigation, links, form labels and button text, including article and error pages.
- Keep initial rendering immediate, persistence unchanged and existing transform, background and border transitions intact. Rapid switches continue from the displayed color.
- Respect reduced motion: settle text colors immediately. Do not animate decorative backgrounds or change mascot/snow behavior.

## Plan

Use native `color 300ms ease-in-out` transitions on the existing rules that own seasonal text colors; extend existing transition lists instead of replacing them. Add shared Gravity brand-text/link rules and preserve the Gravity button's 100ms transform transition when extending its color timing. Use `body .g-button` so lazily loaded Gravity CSS cannot restore its default 150ms color timing. Tab text uses unchanged primary/secondary colors and needs no new transition. Keep reduced-motion handling specific enough to win the cascade. No universal transition rule, new dependencies, JavaScript or provider/caller changes.

Scope: `src/styles/globals.css`; seasonal text rules in Home, AboutMe, Resume, DownloadCv, Writing/Article, ArticlesListContent, ArticlePageContent, ArticleListItem, SkipToNavigationLink, NotFoundView and DoomMachine CSS modules. Tag's accent icon may share the same color timing. Decorative canvas and paper-plane rules are excluded. Existing tests/config/exports/fixtures need no compatibility changes.

## Tasks and validation

- [x] Add the scoped CSS transitions, preserving other transition properties and reduced motion.
- [x] Add focused coverage in the existing winter appearance browser suite for intermediate colors, 300ms duration and endpoints in both directions, including inherited hero text and reduced motion.
- [x] Run TypeScript, repository lint and focused browser checks on desktop/mobile Chromium, Firefox and WebKit; inspect the final diff and record limitations.

## Verification

- Production build, TypeScript, all source CSS checks and focused test ESLint passed. Source ESLint passed with two existing MobileAside hook warnings.
- Eight focused browser checks passed across desktop/mobile Chromium, Firefox and WebKit. They sample the actual transition at 0/150/300ms, verify inherited hero colors and 300ms owner timings for visible links/buttons/section headings, and check immediate reduced-motion endpoints.
- Capture and pause the short transition in the same browser task as the toggle to avoid protocol timing races. Reduced-motion checks exclude existing 0.01ms global transitions after paint.
- The full lint command fails on existing generated builds and scratch scripts in `.playwright-mcp`; these unrelated files were not changed. No full browser suite or deployment was performed.
- Final diff reviewed against the scope; existing winter mascot and snow work remains intact.

# Numeric separators

## Specification

- Format repository-authored JavaScript/TypeScript decimal numeric literals with integer parts of four or more digits using groups of three from the right, for example `100000` becomes `100_000`. Apply consistently to years and ports; preserve values and behavior.
- Cover root configurations, source, scripts and tests, including the existing untracked `winterGesture.ts`. Preserve all unrelated dirty content. Exclude generated files, dependencies, artifacts, CSS, JSON, SQL, strings, URLs and textual payloads; leave hexadecimal, binary, octal, exponent notation and small fractions unchanged.

## Plan and tasks

- [x] Use TypeScript AST/token positions to identify pure decimal literals, including decimal BigInt literals if encountered. Group only the integer part; preserve fractional spelling, suffixes and every byte outside selected literal spans. Already correctly grouped literals need no change.
- [x] Snapshot original and modified contents in the temporary directory, then apply minimal span replacements in descending offset order. Verified census: 146 literals across 31 files, comprising 143 tracked literals and three in the existing untracked `winterGesture.ts`.
- [x] Verify each literal retains its value and the parsed structure remains equivalent, assert all non-literal content is unchanged, and confirm no eligible ungrouped literals remain.
- [x] Run TypeScript checks and scoped ESLint/Prettier checks; use existing relevant tests where needed. Record results and unrelated blockers without cleanup.

No new repository helper, dependency, test, lint enforcement or policy rule is required for this formatting-only change. Do not commit or push without a separate request. CSS feasibility is reviewed separately and does not authorize CSS syntax changes.

## Implementation verification

Applied 146 minimal numeric-token replacements in 31 files. TypeScript AST node kinds and leaf values remain equivalent, parse diagnostics are unchanged, every byte outside replaced numeric spans is identical, and no eligible ungrouped literals remain. Original and modified contents, span inventory, metadata, and the original Git status are preserved in the temporary `portfolio-numeric-separators-snapshot.json` snapshot.

All affected files passed Prettier both before and after the transformation; no whole-file formatting was applied. Independent verification confirmed current contents match the saved modified snapshot and original/current files are byte-identical after removing numeric separators from numeric AST spans.

`pnpm check-types` passed. Scoped ESLint passed for all 31 files with zero errors and two preexisting MobileAside hook warnings; scoped Prettier passed for those files and this specification. Existing sparkle field and engine unit coverage passed all 55 tests across two files.

Full repository lint was not rerun because of the known generated `.playwright-mcp` artifact failures. No full build or browser matrix was needed for this formatting-only change. Existing CRLF and trailing-whitespace issues outside these numeric spans were preserved without cleanup. No commit or push was performed.

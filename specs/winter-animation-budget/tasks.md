# Winter animation budget tasks

Specification: [Responsive winter decorations](spec.md). Implementation details: [Plan](plan.md).

- [x] Preserve the current working copy in an isolated snapshot and record original SHA-256 hashes.
- [x] Establish scoped baseline tests and real-geometry team/trail exit bounds across five viewports.
- [x] Implement snow cadence, simplified low mode, safe static fallback and the shared admission gate.
- [x] Implement worker-only Santa, guarded admission and graceful retirement at the existing route boundaries.
- [x] Review combined worker contracts, lifecycle ownership, inactivity resets and terminal states.
- [x] Run relevant tests, strict types and check-only lint, styles and formatting; identify unrelated baseline failures.
- [x] Verify desktop/mobile production behavior with actual workers, worker absence/failure and static fallback visibility.
- [x] Record functional scroll, click and keyboard results plus controlled input/frame latency measurements.
- [x] Update behavior documentation and record results and browser/GPU limitations.
- [x] Guard each original file with its baseline hash, copy back only reviewed task files and verify delivered hashes.

The isolated production verification copy and its build, server, browser scripts and logs live in Windows TEMP. The user-owned build and server remain untouched.

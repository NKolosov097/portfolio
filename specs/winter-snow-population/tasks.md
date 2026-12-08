# Gradual snow population tasks

Specification: [spec.md](spec.md). Implementation plan: [plan.md](plan.md).

- [x] Snapshot scoped root files and SHA-256 hashes; confirm existing worktree source matches root before editing.
- [x] Start snow at the existing minimum and manage desired counts independently of the live population.
- [x] Grant bounded growth after healthy windows and introduce single fully offscreen flakes on active-time intervals.
- [x] Retire surplus particles in place only after their complete rendered support leaves the field, preserving ordinary speed.
- [x] Reset unused growth and spawn time across pauses, resizes and tier changes; prevent growth during exit.
- [x] Freeze adaptive static snow without reseeding, moving particles or completing fades; repaint rebuilt surfaces synchronously.
- [x] Preserve non-snow eager refits and default engine behavior; update the seasonal architecture description.
- [x] Add deterministic engine, field and controller regression checks.
- [x] Complete related Home/constants suites, strict types and scoped formatting/lint.
- [x] Complete isolated production worker/browser verification and record results in [validation.md](validation.md).
- [x] Review the final diff and guard delivery with baseline root hashes; verify delivered hashes without committing.

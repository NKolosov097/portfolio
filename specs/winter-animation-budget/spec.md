# Responsive winter decorations

## Intent

Keep scrolling, clicking, touch and keyboard navigation responsive while retaining the winter scene where the device has enough spare capacity. Decorations must yield resources before the interface does.

## Required behavior

- Animated snow and Santa require a working worker and transferable canvas. If the snow worker cannot start or fails, show a small static field. If the Santa worker cannot start or fails, do not create a main-thread renderer.
- Normal snow keeps its established appearance. Its rich and middle modes draw at no more than 60 frames per second. The light mode has at most 30 flakes, at most one device pixel per CSS pixel, no glow or pointer response, simpler motion and a 30 FPS ceiling. The last fallback is static. Preserve elapsed-time motion and the existing entering/leaving transitions.
- Adapt to actual frame delivery as well as CPU work. Do not interpret the intentional 30 FPS ceiling as overload. Hidden/offscreen periods and resizes reset measurement windows.
- Start Santa only after healthy snow and healthy main-thread frame delivery have demonstrated spare capacity. Low/static snow, worker unavailability, or sustained overload deny admission. Missing hardware hints alone are not evidence of a weak device.
- Overload discovered after Santa starts requests retirement; it must not remove a visible Santa. Finish the current distant right-to-left pass beyond the left edge, or the current near left-to-right pass beyond the right edge. The entire team and any visible trail must leave before resources are released. Do not begin another pass, including after a long scheduling gap.
- Keep the trajectory and speed unchanged during retirement. Resolution/cadence adaptation may continue while finishing the pass. A performance denial is sticky for the page visit, including theme switches and component remounts, but is not permanently stored across reloads.
- Do not intercept input. Keep decorative surfaces pointer-transparent, scroll/pointer observers passive, expensive rendering/asset preparation outside the main thread, bounded messages and no per-frame React state updates.
- Existing reduced-motion, visibility pause, appearance removal, unmount and genuine context/worker failure behavior may stop immediately. A renderer that has actually failed cannot promise a graceful final flight; it must never recover by blocking the main thread.
- Reduced-motion static rendering, inactivity, theme changes and unmount are not evidence of poor performance. Reset sampling without blocking admission for those transitions; a prior genuine performance denial remains sticky.
- Static preview poses remain usable on worker-capable browsers and bypass production admission sampling. Explicitly selecting Model, Distant or Near after Live begins or completes performance retirement replaces the terminal preview controller through the existing eligibility checks, using the latest selected pose. Handle both event orders: the retirement status may reach the host before or after the static selection. A late retirement notice must recover the selected static pose once, deferring both disposal and creation while hidden/offscreen; selecting Live before eligibility returns cancels the pending replacement. Queued notices must not replace a healthy replacement. Healthy controllers keep seeking in place. Retirement while Live remains selected, another Live selection, and genuine failure must not restart the renderer. A preview must not poison the production visit's admission state.

## Scope and preservation

Preserve the current indexed Santa geometry, assets, materials, normal poses and routes. Preserve unrelated working-copy changes. No dependency, WebAssembly rewrite, GPU benchmark at admission, hardware blacklist, permanent device flag, analytics upload or new preference UI is needed.

## Acceptance

Automated checks must cover cadence at 60/120/144 Hz, 30 FPS time-based movement, static fallback with no animation loop, low-tier budgets, invalid/stale worker reports, sustained-vs-transient overload, hidden/resized windows, admission before any Santa model request, and retirement through both route ends without a following pass. Use real geometry to establish whole-team and trail exit bounds across desktop, portrait and landscape.

Component DOM checks must cover healthy preview controller reuse, explicit static-pose recovery during and after retirement in both notification/selection orders, deferred recovery with the latest selected pose when hidden/offscreen, queued retirement notices after replacement, genuine failure, and unchanged production admission state without preview sampling or an automatic Live restart.

Browser checks must exercise actual workers, unsupported/failing-worker policy, preview rendering, and functional scroll/click/keyboard interactions while effects are active. Record measured latency under a controlled browser test without claiming that browser/OS/GPU failure can never delay input. Run relevant tests, strict types and check-only lint/format gates. Record limitations and any unrelated baseline failures.

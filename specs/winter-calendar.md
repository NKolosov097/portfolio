# Winter appearance calendar

## Behavior

- Each visitor enters winter at local midnight on December 1 and leaves it at local midnight on March 1. February 29 belongs to winter.
- Winter starts enabled. The appearance switch exists only during winter and remains available after a visitor chooses the original appearance.
- Remember an opt-out through navigation and reloads for that winter. Each new December starts fresh. Older preferences without a season and invalid values follow the calendar.
- Apply the same calendar on direct entry, while a page stays open, and when a suspended page resumes. The home page, articles and error views use the same appearance.

## Implementation plan

- Use the original appearance as the server fallback. Resolve the local season and current winter's opt-out in the browser before first paint. Keep the initial React tree compatible with the server markup.
- Keep the calendar and manual selection in the shared appearance provider. Recheck at the next local midnight and on return to the page. Update both CSS and React consumers, including switch availability, and dispose timers and listeners on unmount.
- Scope the opt-out cookie to the December start year and expire it at the end of winter. Switching winter back on clears the opt-out.
- Pin winter-dependent browser tests to a winter date. Cover local boundaries in time zones on opposite sides of UTC, a leap day, manual selection, reload, resume and next winter. Update the appearance notes in the README.

## Implementation tasks

- [x] Add local calendar and scoped preference helpers, with a pre-paint browser bootstrap and original server fallback.
- [x] Synchronize the shared provider, seasonal switch availability, midnight timer and resume listeners; retain manual selection when cookies are unavailable.
- [x] Apply the same appearance bootstrap and provider to the global error document.
- [x] Verify local boundaries, leap day, scoped cookies, bootstrap parity, provider lifecycle and winter-dependent browser behavior. Update the README.

## Browser clock and first visit

- Seasonal interaction tests start before navigation with an advancing local winter clock. Timeouts, keyboard interactions and debounced layout measurements must finish while the test runs. Boundary tests control the clock independently.
- On first visit the mascot starts in the appearance already selected by the calendar bootstrap. Only subsequent appearance changes play the accessory transition.
- Verify winter and opted-out keyboard focus, and the initial hat pose and animation timing, in a production build with the runner outside winter.
- Run the Santa preview in winter too. Exercise the model and flight controls when the browser can create a worker WebGL2 context. On a device without that capability, verify the documented unavailable state and keyboard controls.

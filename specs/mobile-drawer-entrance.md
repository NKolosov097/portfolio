# Winter mobile drawer entrance

## Requirements

On phones, the profile and its controls should slide into view as soon as the visitor opens the drawer. The first opening and subsequent openings should both show the motion. The winter edge decoration may arrive after the profile. It must appear gradually, keep the rectangular feather contour and leave the close control clear. Closing during entry must cancel the pending reveal. Preserve keyboard, scrolling, swipe dismissal, original appearance and the desktop frost. Visitors who request reduced motion should see a stationary drawer and frost.

## Diagnosis

The mobile portal mounts the entire frost SVG with the profile. In a 390px Chromium viewport its 116 descendants were present on the first drawer frame. Its mask started animating while the 300ms panel transform was still in progress. Profiling with fourfold CPU throttling showed synchronous style calculation during mount and large gaps between positions while the mask was animating.

## Plan and tasks

1. Use the existing Gravity UI Drawer entrance and completion callbacks to mount mobile frost after entry, cancel pending work on dismissal and clear readiness after a completed exit. Preserve already visible frost through exit. Give reduced motion the settled presentation at opening. Keep the profile available from the first render.
2. Give the panel an offscreen starting transform for a first styled frame that already has the open status. Respect reduced motion for the panel and veil. Keep the existing swipe transform on its separate inner element.
3. Reuse the feather SVG, close-button mask and painted-frame opacity transition. On mobile keep the growth mask at its final width so fading the frost does not animate an SVG mask or repaint the drawing every frame. Keep desktop growth and the preview controls.
4. Extend the existing drawer browser regression to observe a moving panel before frost mounts and an intermediate frost opacity after entry. Check reopen, interrupted entry, reduced motion and the original appearance. Exercise scrolling, keyboard focus and swipe dismissal. Compare cold and repeat openings in a throttled mobile browser and run the project checks.

## Throttled-browser refinement

With only the delayed frost mount, cold profiles still spent hundreds of milliseconds constructing the portal and initializing the mascot at fourfold CPU throttling. The library's completion callback uses a wall-clock timer, which sometimes fired while the native transform still had visible travel remaining.

5. Prepare the hidden mobile profile when the page is idle at drawer widths. Use the existing idle helper and Drawer mounting option. An earlier tap opens immediately through the normal path. Release the hidden portal when the viewport returns to the desktop layout. Closed profiles must leave page scrolling and focus available and must reopen at the top. Keep frost out of the hidden profile, including with reduced motion.
6. Use the Drawer's panel ref and its native transform transition to wait for actual entry completion. Include the settled case and cancellation during close. Check the panel position when frost is inserted under CPU throttling. The closed-state test should verify that the drawer is hidden and outside the accessibility tree.

## Verification

- Production build, TypeScript, ESLint on the changed source and browser spec, project Stylelint and touched-file formatting passed. The unit suite passed all 596 tests.
- Across the mobile Chromium, Firefox and WebKit profiles, 45 drawer, swipe and avatar lightbox checks passed. Six synthetic-touch checks were skipped by their existing browser capability guard. Extending the native transform in the frost regression confirmed that the fade waits for the moving panel to settle.
- Independent Chromium and WebKit checks covered a tap before idle preparation, two fresh openings, dismissal during entry, resizing a previously hidden profile, a desktop breakpoint change with the lightbox open, and reduced motion at entry or during a running transition. The frost started at opacity zero and reached intermediate opacity on ordinary openings. Reduced motion showed the panel at its final position with fully visible frost from its first displayed frame.
- In three prepared openings at 390 × 844, Chromium sampled the panel's first frame 27–32 ms after the click under ordinary emulation. With fourfold CPU throttling the first visibly moving sample ranged from 284–410 ms, compared with 364–455 ms in the baseline sample. The baseline drew frost during all three slides. The final build drew frost after all three had settled. These browser samples are timing observations from this machine.

The mobile opacity reveal supersedes the mobile growth animation in [the previous entrance specification](./aside-entrance-motion.md). Physical handset timing remains unmeasured.

## CI follow-up for the winter gesture

The tablet WebKit run observed the stowed endpoint when the live reduced-motion test expected the hat to be moving. Before changing appearance again, the test must wait for the browser to deliver the restored motion preference. The gesture sampler must observe the selected mascot entering its gesture, then hold its six native tracks before the next frame. Keep the original endpoint, direction and geometry assertions and the existing CI retry policy.

The shared test helper must return a visible mobile drawer after clicking the opener. Idle preparation can create its hidden SVG before the browser starts the visible animation tracks. The three gesture scenarios passed three times each on tablet WebKit and Chromium with retries disabled (18 passes).

## Mobile frost and dismissal follow-up

On a 390px production page under CPU throttling, Chromium sampled the close state twice with the panel still fully onscreen, then found the portal hidden. Gravity starts its 300ms unmount timer when it receives the close request, independently of the painted transform. The mobile frost also displayed its complete feather geometry throughout the opacity transition.

1. On ordinary dismissal, slide the panel from its current position to the left and fade the veil. Keep the dialog, scroll lock and painted frost available until the actual panel transition finishes. Then release the dialog without replaying the exit. Support the close button, Escape, backdrop and swipe, including dismissal during entry. Preserve reduced motion and release the dialog when switching to desktop.
2. After the panel settles, reveal the existing mobile feather drawing from the outside edges inward while fading it in over roughly 1.2 seconds. Animate a rectangular clip and opacity on an HTML layer around the static SVG. Keep the close-control cutout, theme controls and desktop artwork. Reduced motion shows the complete decoration immediately.
3. Check that the browser paints distinct early, intermediate and settled frost frames. Hold the native exit mid-slide beyond the library timeout and verify the panel stays visible at an intermediate position, then completes dismissal and restores focus. Exercise repeat openings, swipe and reduced motion.

Chromium and WebKit screenshots at 390px showed the outermost feathers first, followed by the branches farther inside. At fourfold CPU throttling, Chromium also sampled the closing panel at offsets of -27, -85, -201 and -289px before removal. Closing partway through entry canceled frost insertion. Backdrop dismissal and switching an open drawer to the desktop viewport released the dialog.

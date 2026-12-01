# Sparkle canvas renderer lifecycle

## Specification

- Switching between original and winter repeatedly must leave the page operational, with the active field ready and no canvas ownership exceptions.
- Each renderer lifecycle owns a fresh canvas. A transferred surface or a surface that already has a main-thread rendering context must never be handed to another worker.
- Live reduced-motion changes, React development effect replay and worker-to-main-thread fallback must work with the same ownership rule.
- Preserve the existing snow/sparkle crossfade, worker rendering, pointer transparency, selectors, field geometry and mascot animation. No dependencies or theme-storage changes.

## Diagnosis

`SparkleLayer` stores the canvas in React markup, but its renderer effect can be cleaned up and rerun independently. The effect-local `isTransferred` resets to false while the DOM canvas remains transferred. `canvasKey` only changes after a worker error, and is not an effect dependency. A later ready message therefore calls `transferControlToOffscreen` on the old surface. Switching through static main-thread rendering can likewise leave a rendering context on the reused canvas.

## Plan

Scope: `SparkleField.tsx`, existing active field/winter browser tests and this document. Existing callers in Home and NotFoundView need no API changes.

1. Let the existing renderer effect create and append its own canvas into the existing field container. React owns the container; the renderer owns its only child. Assign the existing CSS class and active `home-sparkle-field` selector before starting either transport. Remove React's canvas element, `canvasRef` and obsolete `canvasKey` state.
2. Both worker and main-thread cleanup dispose observers/transport and remove that exact canvas. Keep normal worker error/handshake fallback; changing `isWorkerEnabled` rebuilds the effect on a fresh surface, so no extra key is required.
3. Keep `isLeaving` outside renderer dependencies to preserve crossfade and departure motion. The existing departure effect updates the canvas test selector and requests exit; setup reads the field's committed `data-leaving` state for its initial selector. Resuming a retained preset restores the active selector without remounting its field container; development effect replay may restart its renderer.
4. Extend browser checks to capture page errors, wrap the real transfer method to reject repeated ownership and test rapid theme switches, live reduced-motion cycles and worker fallback. Check active ready state and fresh surfaces when the renderer restarts. Remove the previous mascot-test canvas fallback workaround now that real worker lifecycles are safe.
5. Run types, scoped ESLint/format checks, sparkle helper tests, field/browser regression cases and the previously isolated mascot live-motion test. Use the running development server for the real effect replay scenario; preserve unrelated edits.

## Tasks

- [x] Give each renderer effect a fresh owned canvas and dispose it with its transport.
- [x] Add real-browser ownership/restart coverage and restore real-worker mascot coverage.
- [x] Verify types, lint, helper tests and Chromium/Firefox/WebKit regressions; review the final diff against this specification.

## Verification

- Fresh TypeScript, scoped ESLint, Prettier and diff checks passed. All 34 transport/controller/engine unit tests passed.
- Broad and focused sequential runs covered 37 applicable browser scenarios across Chromium, Firefox and WebKit. Repeated theme switching, live reduced-motion cycles, real worker failure/fallback, snow geometry and real-worker mascot motion passed without canvas ownership exceptions.
- Two worker-only scenarios are skipped in the installed WebKit, which has neither `OffscreenCanvas` nor `transferControlToOffscreen`. Its main-thread canvas lifecycle and mascot reduced-motion scenarios remain active and passed.
- A direct Firefox reproduction of the original live-motion crash completed with zero page errors. Manual theme switching confirmed that the field container persists while development effect replay replaces its canvas safely.
- The temporary dev-server configuration used one worker and a 15-second expectation timeout because the hero deliberately defers field mounting until idle. Production configuration was unchanged; a production build was not run against the active development server.

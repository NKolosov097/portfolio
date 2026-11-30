# Rendered contact accuracy and repeated encounters

## Requirement and diagnosis

Planted feet must land inside the actual rendered surname ink, including fractional layout positions. The encounter repeats after approximately four seconds hidden, emerges continuously from the previous pose and contacts, and retains reduced-motion/visibility/unmount behavior. This supersedes the earlier finite-encounter option.

An independent screenshot check rendered the real DOM heading in white, changing only color and hiding the decorative canvas. It compared planned screen-space endpoints with screenshot glyph pixels, not with the canvas mask that generated them. Existing outbound/inbound contacts missed actual ink at 109/416 endpoints at 1440px, 187/416 at 390px and 118/432 at 320px. Every miss was within one CSS pixel of actual ink. Candidate selection accepts thresholded boundary pixels, but integer canvas raster coverage differs slightly from fractionally positioned DOM glyph coverage. Moving the baseline arbitrarily is not justified by this evidence.

## Contact correction

In `selectFootTarget`, require the candidate and all eight immediate neighbors to satisfy the existing raw mask `isSolid`. This one-CSS-pixel interior margin absorbs the observed raster-boundary difference. Apply it only to target selection; preserve raw masks for bounds, guide placement and occlusion. Keep actual hip reach constraints and fixed stance coordinates. Use the same rule during initial placement, ordinary swings and corrections through their shared selector.

With this change evaluated in memory, actual screenshot checks had zero misses at all three widths. Expanded validation included initial and final contacts for every outbound, inbound, edge-approach and retreat transaction across five consecutively seeded encounters: 5360/5360 contacts on ink at 1440px, 5232/5232 at 390px, 5008/5008 at 320px. Every stationary endpoint during a transaction is one of these fixed contacts. Swing positions are intentionally airborne and are excluded from planted-contact assertions. Diagnostic scripts and screenshots are under `test-results/spider-screen-contact*`, `spider-screen-inset*` and `spider-loop-contact*`.

## Small continuous loop

Reuse existing transaction geometry and playback. Add a pure `reverseTransactions` helper: reverse array order; swap each transaction's startPose/endPose and contactsBefore/contactsAfter; preserve activeLegIndices and isCorrective. The existing smoothstep and sine lift are symmetric, so the reversed foot path follows the validated original trajectory backwards. Input duration remains the existing `config.inputPerTransaction` per transaction; there is no new speed or duration metadata.

After the current concealment fold finishes:

1. Hold the exact masked final retreat frame for 4000ms of active visible time.
2. Reverse the fold from 1 to 0 on that same pose/feet while still masked.
3. Play reversed retreat transactions under the glyph mask to the transparent outer-edge position.
4. Play reversed edge-approach transactions without the glyph mask, arriving at the previous inbound-home pose with its exact contacts.
5. Start the next outbound encounter seeded from this emergence endpoint, rather than resetting to the original encounter's initial feet or orientation.

Allow `buildScene(maskData, text, outboundSeed?: IWalkSeed)` and pass this optional seed only to its first `buildTransactionSequence`; the rest of scene construction already carries seeds forward. Prepare the next scene once during the hidden pause. Derive its outbound seed from the final reversed edge-approach transaction using the existing `nextSeed`: endPose, contactsAfter, and the opposite of its active group. In terms of the original first edge-approach transaction, these are startPose, contactsBefore, and the opposite of that transaction's active group. Do not reset contacts using a new nominal lookup.

Keep current scene arrays until emergence finishes. At the exact endpoint, replace scene data with the prepared scene and initialize its outbound playback. Existing phase-frame resolution must use the appropriate current/reversed array. Masking stays enabled during the hidden wait, unfolding and reversed retreat; it switches off only at the outer edge where the body has zero ink overlap. This is the reverse of the already-verified concealment transition.

Add only the playback states needed for unfolding and the two reversed arrays, plus hidden elapsed time and one prepared next scene. Existing frame delta and visibility gates can count the hidden wait; no independent timer is necessary. Remove the unconditional cancellation merely because the phase is hidden. Still cancel on reduced motion, document hiding, leaving the viewport and unmount. If next-scene planning fails, retain the existing hidden pose and stop callbacks until geometry is rebuilt; never teleport to the original start. A changed language or layout discards prepared old geometry and starts a fresh valid scene as before.

Five consecutively seeded complete scenes succeeded at all three tested widths with the inset selector. Their outbound/inbound lengths varied naturally with carried orientation, while both edge routes remained seven transactions. The continuity approach therefore does not depend on identical initial contacts or an accidentally periodic pose.

## Focused acceptance

- Keep unit checks for the one-pixel contact margin and add reverse-transaction boundary/trajectory equivalence and next-seed continuity.
- Run the actual DOM screenshot contact check across desktop/mobile for all four route groups, including initial contacts. White-only text styling is a diagnostic convenience and must not change font, geometry or layout.
- Observe at least two excursions separated by the hidden pause, with continuous pose/feet at emergence and next-outbound boundaries. Confirm no body pop when masking switches.
- Check reduced motion initially and while looping, visibility suspension and unmount cleanup. Run affected unit/browser tests, TypeScript and scoped lint/style/format checks. Do not rerun unrelated large suites without a regression reason.

The existing folding phase deliberately lifts/retracts legs behind the glyph; its interpolated folded points are not planted gait contacts. Do not use them as evidence that a stationary stance foot is allowed outside ink. During walking and stationary supported poses, use the validated contact endpoints unchanged.

# Santa geometry storage optimization

## Intent

Reduce the memory and upload cost of the existing Santa model without changing its appearance or animation. Merged rigid details currently duplicate shared vertices.

## Requirements

- Preserve the ordered triangles and every rendered position, normal and UV value of the existing rigid details exactly, including seams and hard edges.
- Preserve materials, mesh names, geometry sharing, animation, routes, particle effects, resource ownership and disposal.
- Reduce the combined vertex and index storage of the merged rigid surfaces by at least 50% from the measured 2,193,024-byte baseline. Measure the actual result; do not claim the earlier theoretical maximum as delivered.
- Keep the model's triangle and draw-call counts unchanged. Do not simplify the model or reduce rendering quality.
- Add a regression check for exact expanded triangle attributes and the storage reduction. Existing model, animation and renderer tests must remain green.
- Verify static Model, Distant and Near views at desktop and mobile sizes, with any rendering limitations recorded.
- Keep all authored artifacts in English and use existing dependencies. Preserve unrelated working-copy changes and the user's running server.

## Scope

Only rigid geometry storage is in scope. The approximately 0.041 ms repeated matrix pass is deferred because changing transform ownership has a weaker benefit and more animation risk. Rust, WebAssembly, GPU simulation, new assets and changes to frame scheduling are excluded.

## Evidence and acceptance

The read-only audit counted 14 unique merged surfaces with 68,532 nonindexed vertex records. Exact full-attribute deduplication estimated 726,536 bytes, but preserving authored indexing may deliver a slightly smaller saving and is acceptable within the storage requirement. Acceptance requires actual before/after measurements, exact triangle-attribute equivalence, focused tests, type/lint checks, and browser visual inspection. GPU FPS improvement is not an acceptance claim.

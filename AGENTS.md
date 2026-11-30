# Shared code quality rules

- Keep code strictly typed wherever possible. Prefer precise types and safe inference; do not weaken types for convenience or use `any` unless no safer option exists.
- Add a concise one-line comment above every function and above complex `useEffect`, `useMemo`, `useCallback`, or similar logic. Explain intent or rationale instead of restating the implementation.
- Do not use `!important` until component APIs, CSS custom properties, cascade order, and selector specificity have been checked. If it is genuinely unavoidable, add a one-line comment explaining why.

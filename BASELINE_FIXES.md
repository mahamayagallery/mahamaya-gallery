# Baseline verification fixes

The terminal output you shared showed that `npm install` completed and `npm test` passed (1 test file, 3 tests).

The original lint and type-check failures are addressed in this overlay:
- JSX apostrophes are escaped in the files flagged by ESLint.
- Guest favourites now subscribe to localStorage through `useSyncExternalStore`, rather than setting React state synchronously in an effect.
- Event face-index permission uses a wrapper server action with a `Promise<void>` return type for the HTML form.
- Event action error messages now have safe fallbacks, and internal navigation uses Next.js router navigation.

The log also showed:
- `npm run build3` did not run. The correct command is `npm run build`.
- npm reported one high severity audit issue but did not include its package/advisory details. Do not run `npm audit fix --force` blindly. Run `npm audit` and review the specific advisory.
- Existing non-fatal warnings (such as `<img>` usage and an unused variable) may remain.

This updated bundle has not been executed in your Codespace. Apply it and run:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm audit
```

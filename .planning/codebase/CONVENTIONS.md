# Coding Conventions

**Analysis Date:** 2026-04-23

## Naming Patterns

**Files:**
- React components: PascalCase `.tsx` files (e.g., `AnimatedRefresh.tsx`, `FatalError.tsx`)
- Hooks: camelCase `use`-prefixed `.ts` or `.tsx` files (e.g., `useAccounts.ts`, `useCachedSchedules.tsx`)
- Non-component utilities: camelCase `.ts` files (e.g., `arithmetic.ts`, `months.ts`)
- Platform variants: suffixed with `.electron.ts`, `.api.ts`, `.browser.ts` (e.g., `index.electron.ts`)
- Mobile variants: `.mobile.test.ts` suffix for mobile-specific E2E tests

**React Components:**
- Always named exports (never default exports from component files)
- PascalCase names enforced by ESLint rule `react/jsx-pascal-case`
- Props type named `<ComponentName>Props` directly above the component function
- Example: `type AnimatedRefreshProps = { animating: boolean; ... }`

**Functions:**
- Pure functions: use the `function` keyword (not arrow functions assigned to `const`)
- Hook return values: follow boolean auxiliary verb pattern (`isLoaded`, `hasError`, `isLoading`)
- Named exports enforced via `import/no-default-export` rule (exceptions: migrations, `*.config.*` files)

**Variables:**
- Descriptive names with auxiliary verbs for booleans: `isLoaded`, `hasError`, `offBudget`
- `const` preferred; `var` is banned (`eslint/no-var`)

**Types:**
- Use `type` not `interface` (enforced by `typescript/consistent-type-definitions: ["error", "type"]`)
- Avoid `enum` — use objects or union types instead
- Model types live in `packages/loot-core/src/types/models/` as named `type` exports
- Example from `packages/loot-core/src/types/models/account.ts`:
  ```typescript
  export type AccountEntity = {
    id: string;
    name: string;
    offbudget: 0 | 1;
    closed: 0 | 1;
    // ...
  };
  ```

## Code Style

**Formatter:**
- `oxfmt` (version `^0.44.0`)
- Run: `yarn lint:fix` (formats + auto-fixes)
- Check: `yarn lint` (no writes)
- Pre-commit hook via Husky + lint-staged runs `oxfmt` and `oxlint`

**Linter:**
- `oxlint` (version `^1.59.0`) with `--type-aware` flag
- Config: `/.oxlintrc.json`
- Plugins: `react`, `typescript`, `import`, `jsx-a11y`, `perfectionist`
- Custom plugin: `packages/eslint-plugin-actual/lib/index.js`

**Key Lint Rules:**
- `typescript/no-explicit-any`: error — avoid `any`
- `typescript/consistent-type-imports`: error — must use `import type` for type-only imports
- `import/no-default-export`: error — no default exports (except migrations and config files)
- `react/self-closing-comp`: error — self-close elements with no children
- `react/jsx-boolean-value`: error — explicit boolean props required
- `eslint/eqeqeq`: `["error", "smart"]` — use `===`
- `actual/no-untranslated-strings`: error — all user-facing strings must use i18n (disabled in test files)
- `actual/prefer-logger-over-console`: error — use `logger` from `#platform/server/log` in `loot-core`; disabled in test files

## Import Organization

Imports are sorted by `perfectionist/sort-named-imports` and organized manually in this order:

1. React imports (e.g., `import React from 'react'`)
2. Built-in Node.js modules
3. External packages (npm, e.g., `react-router`, `date-fns`)
4. Internal workspace packages (`@actual-app/components`, `@actual-app/core`)
5. Internal absolute imports using `#` aliases (e.g., `#hooks/useAccounts`)
6. Relative imports (`./`, `../`)

**Type imports:** Always use `import type` for type-only imports (enforced by `typescript/consistent-type-imports`). Inline type imports are also valid: `import { type ComponentType } from 'react'`.

**Path Aliases (desktop-client):**
The `#` prefix maps to `src/` subdirectories via `package.json` `imports` field:
- `#accounts` → `src/accounts/index.ts`
- `#hooks/*` → `src/hooks/*.ts`
- `#components/*` → `src/components/*.tsx`
- `#redux` → `src/redux/index.ts`
- `#mocks` → `src/mocks.tsx`
- `#style` → `src/style/index.ts`
- Full list in `packages/desktop-client/package.json` under `"imports"`

`loot-core` uses `#` subpath imports similarly (e.g., `#server/db`, `#shared/months`, `#platform/server/log`).

**Restricted Imports:**
- Do NOT import `useNavigate` from `react-router` — use `src/hooks` version
- Do NOT import `useDispatch`, `useSelector`, `useStore` from `react-redux` — use `#redux`
- Do NOT import `colors` from style files — use `theme` instead
- Do NOT import theme files directly from `style/themes/*`
- Do NOT import `@actual-app/web/**` from inside `loot-core`
- Do NOT import platform-specific files (`.api`, `.electron`) directly

## Error Handling

**Pattern in server code:**
- Throw `Error` objects for logic errors: `throw new Error('message')`
- Custom error classes: `HTTPError`, `ValidationError` exist in `packages/loot-core/src/server/`
- Catch blocks log via `logger.error(...)` in `loot-core` server code
- No-throw-literal: `eslint/no-throw-literal` prevents throwing plain strings

**Pattern in React components:**
- `react-error-boundary` is used (`ErrorBoundary`, `useErrorBoundary`) in `packages/desktop-client/src/components/App.tsx`
- Fatal errors render `<FatalError />` component

## Logging

**In `loot-core` server code:**
- Use `logger` from `packages/loot-core/src/platform/server/log/index.ts`
- Methods: `logger.info()`, `logger.warn()`, `logger.error()`, `logger.debug()`, `logger.log()`
- `console.*` is forbidden in `loot-core` by `actual/prefer-logger-over-console`
- `logger` respects verbose mode — `info`/`log`/`debug` are silenced unless verbose

**In React/client code:**
- `console.error` is acceptable; `logger` is for server-side
- Test files: `onConsoleLog` in vitest config suppresses non-error output

## Comments

**When to Comment:**
- Complex algorithms, non-obvious workarounds, or platform-specific quirks get inline comments
- `// @ts-strict-ignore` at top of file signals legacy code not yet migrated to strict mode (233 such files exist)
- `// oxlint-disable-next-line rule-name -- reason` for intentional rule suppression
- TODO comments for planned fixes: `// TODO: fix issues and remove this`
- `// no default` comment required when intentionally omitting `default` in `switch` with `eslint/default-case`

**JSDoc/TSDoc:**
- Not systematically used; code uses descriptive type signatures instead
- JSDoc comments appear in page model files for Playwright E2E (explains non-obvious browser behavior)

## Function Design

**Size:** Functions are kept focused — utility functions are typically under 30 lines

**Parameters:**
- Destructure props in function signature: `function MyComponent({ prop1, prop2 }: MyComponentProps)`
- For functions with many optional params, use a single options object

**Return Values:**
- React components return JSX (no implicit returns from complex bodies)
- Prefer explicit `return` statements for clarity
- `eslint/array-callback-return` enforces explicit returns in array callbacks

## React Patterns

**React Compiler:**
- `babel-plugin-react-compiler` is active for all `.jsx`/`.tsx` files in `packages/desktop-client/src/`
- Do NOT add manual `useCallback`, `useMemo`, or `React.memo` — the compiler handles memoization
- Inline callbacks and values are preferred

**Hooks:**
- Custom hooks in `packages/desktop-client/src/hooks/`
- Contexts provided via dedicated `Provider` components (e.g., `SchedulesProvider` in `useCachedSchedules.tsx`)
- Hooks throw when used outside their required provider: `throw new Error('useCachedSchedules must be used within a SchedulesProvider')`

**State Management:**
- Redux via `@reduxjs/toolkit` — slices in feature directories (e.g., `src/accounts/accountsSlice.ts`)
- Server data: `@tanstack/react-query` — queries defined in `*Queries` objects (e.g., `accountQueries.list()`)
- `useSelector`, `useDispatch`, `useStore` must be imported from `#redux` (not `react-redux`)

**JSX Style:**
- `react/jsx-curly-brace-presence`: error — no unnecessary `{}` around string literals
- `react/jsx-no-useless-fragment`: error — no empty `<></>`
- `react/self-closing-comp`: error — `<MyComp />` not `<MyComp></MyComp>`
- Use `<Link>` not `<a>` (enforced by `actual/no-anchor-tag`)
- `condition && <Component />` for conditional rendering (not ternary with null)

## Module Design

**Exports:**
- Named exports exclusively (default exports banned)
- Barrel files (`index.ts`, `index.tsx`) aggregate exports for feature directories

**Barrel Files:**
- Used in `src/accounts/index.ts`, `src/hooks/` (individual files, not barrel), `src/redux/index.ts`
- Feature slices export their actions and selectors from their own files

## Internationalization

**Rule:** All user-facing strings must use i18n (enforced by `actual/no-untranslated-strings`)
- Prefer `<Trans>` component over `t()` function (enforced by `actual/prefer-trans-over-t`)
- Use `useTranslation()` hook from `react-i18next` for `t()` when needed
- Generate translation files: `yarn generate:i18n`

## Financial Numbers

**Rule:** Standalone financial numbers must use `FinancialText` component or `styles.tnum` directly
- Component: `packages/desktop-client/src/components/FinancialText.tsx`
- Direct style: `style={{ ...styles.tnum }}`
- Applies tabular numeric font feature for aligned columns

## TypeScript Strictness

**Per-package strictness:**
- `packages/desktop-client`: `strict: false` in tsconfig + `typescript-strict-plugin` (paths: ["."])
- `packages/loot-core`: uses `typescript-strict-plugin`
- Files with `// @ts-strict-ignore` at the top opt out of strict checks for that file
- Target: ES2022 across all packages
- `moduleResolution: "bundler"` in root tsconfig

**Type Assertions:**
- Avoid `as` and `!` — use `satisfies` for type narrowing instead
- `typescript/no-explicit-any`: error — no `any` types
- `typescript/ban-ts-comment`: error — no `@ts-ignore` / `@ts-expect-error`

---

*Convention analysis: 2026-04-23*

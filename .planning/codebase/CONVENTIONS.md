# Coding Conventions

**Analysis Date:** 2025-02-12

## Naming Patterns

**Files:**
- Kebab-case for general TypeScript/JavaScript files: `src/platform/server/fs/index.ts`.
- PascalCase for React components: `src/components/App.tsx`, `src/components/BankSyncStatus.tsx`.
- Test files: `[filename].test.ts` or `[filename].test.tsx`.

**Functions:**
- camelCase: `loadBudget`, `getCategoryGroups`, `createCategoryGroup`.

**Variables:**
- camelCase: `budgetName`, `groups`, `transaction`.
- UPPER_SNAKE_CASE for constants or global flags: `IS_TESTING`.

**Types:**
- PascalCase: `RuleEntity`, `AccountPage`.
- Enforced use of `type` over `interface`: `type User = { ... }`.

## Code Style

**Formatting:**
- Tool used: `oxfmt`.
- Configuration: `.oxfmtrc.json`.
- Enforced via pre-commit hooks (Husky + lint-staged).

**Linting:**
- Tool used: `oxlint` (replacement for ESLint, significantly faster).
- Configuration: `.oxlintrc.json`.
- Key rules:
  - `--type-aware` linting enabled.
  - No default exports (`import/no-default-export`).
  - Strict accessibility rules (`jsx-a11y/*`).
  - No `FunctionComponent` or `FC` types for React components.
  - Use Actual-specific hooks instead of direct `react-router` or `react-redux` hooks.

## Import Organization

**Order:**
1. Built-in modules (e.g., `fs`, `path`).
2. External dependencies (e.g., `react`, `vitest`).
3. Subpath imports starting with `#` (e.g., `#platform/*`, `#server/*`).
4. Workspace dependencies (e.g., `@actual-app/core`).
5. Local relative imports.

**Path Aliases:**
- Extensive use of subpath imports defined in `package.json` (`imports` field):
  - `#platform/server/log`: Resolves to different implementations based on environment (electron, api, default).
  - `#server/*`: Maps to `src/server/*`.
  - `#types/*`: Maps to `src/types/*`.

## Error Handling

**Patterns:**
- Standard `throw new Error('message')` for unexpected or fatal errors.
- Async error handling with `.catch()` or `try/catch` wrapping async calls.

## Logging

**Framework:** Custom logger.

**Patterns:**
- Import logger from `#platform/server/log`.
- Patterns: `logger.log()`, `logger.warn()`, `logger.error()`, `logger.info()`.
- Rule: `actual/prefer-logger-over-console` enforces using the logger instead of `console.log`.

## Comments

**When to Comment:**
- Complexity: Explaining tricky logic, especially in CRDT or SQL operations.
- Workarounds: Documenting why a specific hack is necessary (e.g., in `packages/desktop-client/e2e/fixtures.ts`).

**JSDoc/TSDoc:**
- Observed in utility functions and core logic to describe parameters and behavior.

## Function Design

**Size:** Generally modular and focused.

**Parameters:** Prefer destructuring for multiple parameters in complex functions.

**Return Values:** Consistent use of Promises for async operations.

## Module Design

**Exports:**
- Named exports preferred.
- No default exports (enforced by lint).

**Barrel Files:**
- Frequent use of `index.ts` files to export package or directory contents.

---

*Convention analysis: 2025-02-12*

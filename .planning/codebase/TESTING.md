# Testing Patterns

**Analysis Date:** 2025-02-12

## Test Framework

**Runner:**
- `vitest` [v4.1.2] - Primary runner for unit and integration tests.
- `playwright` - Primary runner for E2E and Visual Regression Testing (VRT).
- Config: `vitest.config.ts` (root), `packages/*/vitest.config.ts`, `playwright.config.ts`.

**Assertion Library:**
- `vitest` (expect)
- `@playwright/test` (expect)

**Run Commands:**
```bash
yarn test               # Run all tests using lage (monorepo task runner)
yarn test:debug         # Run tests without cache
yarn playwright         # Run playwright E2E tests
yarn vrt                # Run visual regression tests
```

## Test File Organization

**Location:**
- Co-located: `src/some-file.test.ts`
- Snapshots: `__snapshots__/` directory relative to the test file.
- E2E: `packages/desktop-client/e2e/`.

**Naming:**
- Unit/Integration: `*.test.ts`, `*.test.tsx`.
- E2E: `*.test.ts` (inside `e2e/` folder).

**Structure:**
```
packages/[package]/src/
├── file.ts
├── file.test.ts
└── __snapshots__/
    └── file.test.ts.snap
```

## Test Structure

**Suite Organization:**
```typescript
import { vi, describe, test, expect, beforeEach, afterEach } from 'vitest';

describe('Module Name', () => {
  beforeEach(async () => {
    // Setup logic
  });

  afterEach(async () => {
    // Teardown logic
  });

  test('should perform specific action', async () => {
    // Execution
    // Assertion
    expect(result).toBe(expected);
  });
});
```

**Patterns:**
- `beforeEach`: Used for setting up fresh test data or mocking filesystem.
- `afterEach`: Used for cleanup, clearing global state.
- `toMatchSnapshot()`: Widely used for complex object structures and UI states.

## Mocking

**Framework:** `vitest` (vi).

**Patterns:**
```typescript
import { vi } from 'vitest';

vi.mock('../path/to/module', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    mockedFunction: vi.fn(),
  };
});
```

**What to Mock:**
- Filesystem (`fs`).
- Database calls (via mocking the sqlite implementation or using a test DB).
- External APIs.
- Platform-specific globals (`backend`, `FS`).

**What NOT to Mock:**
- Pure logic / Utility functions.
- Core business rules (tested via integration).

## Fixtures and Factories

**Test Data:**
```typescript
// Example from packages/api/methods.test.ts
async function createTestBudget(templateName: string, name: string) {
  // copies template sqlite/json files to a mock budget path
}
```

**Location:**
- `packages/loot-core/src/mocks/`
- `packages/desktop-client/e2e/fixtures.ts`
- `packages/desktop-client/e2e/page-models/`

## Coverage

**Requirements:** No explicit global threshold found, but `lage` handles task execution and reporting.

**View Coverage:**
```bash
yarn vitest run --coverage
```

## Test Types

**Unit Tests:**
- Fast tests for isolated logic.
- Located next to source files.

**Integration Tests:**
- Tests for API methods and core logic involving multiple modules.
- Often use a test database (`db.sqlite`).
- Example: `packages/api/methods.test.ts`.

**E2E Tests:**
- Playwright-based tests in `packages/desktop-client/e2e/`.
- Covers full user flows: account creation, transactions, transfers.
- Includes Theme-aware screenshot testing (`toMatchThemeScreenshots`).

## Common Patterns

**Async Testing:**
- Always use `async/await`.
- `expect(promise).resolves.toBe(...)`.

**Error Testing:**
- `expect(() => someFunc()).toThrow()`.
- `await expect(asyncFunc()).rejects.toThrow()`.

---

*Testing analysis: 2025-02-12*

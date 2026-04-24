# Testing Patterns

**Analysis Date:** 2026-04-23

## Test Framework

**Unit/Integration Runner:**
- Vitest (version `^4.1.2`)
- Root config: `/vitest.config.ts` (aggregates all workspace configs via `projects:`)
- Per-package configs: see "Per-Package Configs" section below

**E2E Runner:**
- Playwright (version `1.59.1`)
- Config: `packages/desktop-client/playwright.config.ts`
- Electron E2E: `packages/desktop-electron/playwright.config.ts`

**Assertion Library:**
- Vitest built-in `expect` (Jest-compatible)
- `@testing-library/jest-dom` for DOM assertions (imported in `setupTests.ts`)
- Playwright `expect` extended with `toMatchThemeScreenshots` custom matcher

**React Testing:**
- `@testing-library/react` (version `16.3.2`)
- `@testing-library/user-event` (version `14.6.1`) for user interaction simulation
- `@testing-library/dom` (version `10.4.1`)

**Run Commands:**
```bash
yarn test              # Run all tests across all packages (via lage, with caching)
yarn test:debug        # Run all tests without cache (for debugging)

# Package-specific
yarn workspace @actual-app/core run test
yarn workspace @actual-app/web run test   # vitest --run in jsdom environment

# E2E
yarn e2e               # Playwright E2E (chromium)
yarn vrt               # Visual regression tests (VRT=true)
yarn vrt:docker        # VRT in Docker for consistent snapshots

# E2E for specific file
yarn workspace @actual-app/web run playwright test accounts.test.ts --browser=chromium
```

## Test File Organization

**Location:**
- Unit tests: co-located with source files (same directory, `.test.ts` / `.test.tsx` suffix)
- E2E tests: `packages/desktop-client/e2e/` (separate directory)
- Electron E2E: `packages/desktop-electron/e2e/`

**Naming:**
- Unit/integration: `<name>.test.ts` or `<name>.test.tsx`
- E2E desktop: `<feature>.test.ts` (e.g., `accounts.test.ts`, `budget.test.ts`)
- Mobile E2E: `<feature>.mobile.test.ts` (e.g., `accounts.mobile.test.ts`)
- Web-environment component tests in component-library: `<name>.web.test.tsx`

**Structure:**
```
packages/loot-core/src/
  shared/
    arithmetic.ts
    arithmetic.test.ts    ← co-located unit test
  server/
    __snapshots__/        ← snapshot files alongside tests
    main.test.ts

packages/desktop-client/
  src/
    components/
      accounts/
        Balance.tsx
        Balance.test.tsx  ← co-located component test
  e2e/
    accounts.test.ts
    accounts.mobile.test.ts
    fixtures.ts
    page-models/          ← reusable page interaction models
      account-page.ts
      navigation.ts
      ...
```

## Per-Package Vitest Configs

**Root** (`/vitest.config.ts`):
- Aggregates all projects; only shows `console.error` output

**`packages/loot-core`** — Node environment (default):
- Config: `packages/loot-core/vitest.config.ts`
- `globals: true`, `setupFiles: ['./src/mocks/setup.ts']`
- `maxWorkers: 2`
- Conditions: `electron`, `module`, `node`

**`packages/loot-core`** — Web/jsdom environment (subset):
- Config: `packages/loot-core/vitest.web.config.ts`
- `environment: 'jsdom'`, `globals: true`
- Only includes: `src/platform/server/sqlite/index.test.ts`, `src/platform/server/fs/index.test.ts`

**`packages/desktop-client`** — jsdom environment:
- Config: embedded in `packages/desktop-client/vite.config.mts` under `test:`
- `environment: 'jsdom'`, `globals: true`
- `setupFiles: './src/setupTests.ts'`, `testTimeout: 10000`, `maxWorkers: 2`
- Include: `src/**/*.{test,spec}.?(c|m)[jt]s?(x)`

**`packages/component-library`** — Web/jsdom:
- Config: `packages/component-library/vitest.web.config.ts`
- `environment: 'jsdom'`, `globals: true`
- Include: `src/**/*.web.test.(js|jsx|ts|tsx)`

**`packages/sync-server`**:
- Config: `packages/sync-server/vitest.config.ts`
- `globals: true`, uses `globalSetup: ['./vitest.globalSetup.js']`
- `maxWorkers: 2`

**`packages/crdt`**:
- Config: `packages/crdt/vitest.config.mts`
- `environment: 'node'`, `globals: true`, `maxWorkers: 1`, `isolate: false`

## Test Structure

**Suite Organization (Vitest globals are enabled — no imports needed):**

Simple utility tests:
```typescript
// packages/loot-core/src/shared/arithmetic.test.ts
import { evalArithmetic } from './arithmetic';

describe('arithmetic', () => {
  test('handles simple addition', () => {
    expect(evalArithmetic('10 + 10')).toEqual(20);
  });
});
```

Database/server integration tests:
```typescript
// packages/loot-core/src/server/sheet.test.ts
beforeEach(global.emptyDatabase());

describe('Spreadsheet', () => {
  test('transferring a category triggers an update', async () => {
    // Uses in-memory SQLite via global.emptyDatabase()
    await insertTransactions();
    expect(value).toMatchSnapshot();
  });
});
```

React component tests:
```typescript
// packages/desktop-client/src/components/FatalError.test.tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TestProviders } from '#mocks';

describe('FatalError', () => {
  it('renders the SharedArrayBuffer message', () => {
    render(<FatalError error={error} />, { wrapper: TestProviders });
    expect(screen.getAllByText(/SharedArrayBuffer/).length).toBeGreaterThan(0);
  });
});
```

**Patterns:**
- `beforeEach` / `afterEach` for setup/teardown
- `describe` for grouping related tests
- `test` or `it` interchangeably (both used across codebase)
- `global.emptyDatabase()` in loot-core server tests for a fresh in-memory SQLite DB
- `global.stepForwardInTime()` / `global.resetTime()` for time manipulation in sync tests

## Mocking

**Framework:** Vitest (`vi.mock`, `vi.fn`, `vi.spyOn`, `vi.mocked`, `vi.hoisted`)

**Module-level mocks:**
```typescript
// At top of test file — hoisted automatically by Vitest
vi.mock('@actual-app/core/platform/client/connection', () => import('#mocks/connection'));
vi.mock('../../hooks/useSyncedPref', () => ({
  useSyncedPref: vi.fn().mockReturnValue([undefined, vi.fn()]),
}));
vi.mock('../../hooks/useFeatureFlag', () => ({
  useFeatureFlag: vi.fn(() => false),
}));
```

**Spy-based mocks:**
```typescript
const spy = vi.spyOn(console, 'warn').mockImplementation(() => null);
vi.mocked(useCachedSchedules).mockReturnValue({ isLoading: false, schedules: [] });
vi.mocked(useSheetValue).mockReturnValueOnce(null).mockReturnValueOnce(-5000);
```

**Global setup mocks (loot-core):**
Declared in `packages/loot-core/src/mocks/setup.ts`:
```typescript
vi.mock('#platform/client/connection');
vi.mock('#platform/exceptions');
vi.mock('#platform/server/asyncStorage');
vi.mock('#platform/server/connection');
vi.mock('#server/post');
```

**What to Mock:**
- Platform-specific connection/transport layers
- Hooks that depend on Redux state or query client (when testing isolated component behavior)
- `react-virtualized-auto-sizer` (mocked globally in `setupTests.ts` to return fixed dimensions)
- `i18next` and language modules in i18n tests
- `Date.now` (fixed to `123456789` in test setup for deterministic results)
- `crypto.randomUUID` (returns `'id' + incrementingNumber` for stable IDs)

**What NOT to Mock:**
- Real business logic utilities (`arithmetic.ts`, `months.ts`, etc.)
- In-memory SQLite database (use the real `global.emptyDatabase()` helper)
- The actual Redux store (use `configureTestAppStore` from `src/mocks.tsx`)

## Fixtures and Factories

**Test Data Generators:**
Located in `packages/loot-core/src/mocks/index.ts`:
```typescript
import { generateAccount, generateCategoryGroups, generateTransaction } from '@actual-app/core/mocks';

const accounts = [generateAccount('Bank of America')];
const categoryGroups = generateCategoryGroups([
  { name: 'Investments and Savings', categories: [{ name: 'Savings' }] }
]);
```

**Local factory helpers in tests:**
```typescript
function makePayee(name: string, options?: { favorite: boolean }): PayeeEntity {
  return {
    id: name.toLowerCase() + '-id',
    name,
    favorite: options?.favorite ?? false,
    transfer_acct: undefined,
  };
}

function makeSchedule(id: string, amount: number, accountId: string): ScheduleEntity {
  return { id, /* ... */ } satisfies ScheduleEntity;
}
```

**`satisfies` for type-checked fixtures:**
Use `satisfies EntityType` to ensure factory functions return correctly typed objects without losing literal types:
```typescript
return { id, rule: 'rule-1', ... } satisfies ScheduleEntity;
```

**React test providers:**
`packages/desktop-client/src/mocks.tsx` exports `TestProviders` (Redux + QueryClient):
```typescript
render(<MyComponent />, { wrapper: TestProviders });
// or
render(<TestProviders><MyComponent /></TestProviders>);
```

The `createTestQueryClient()` helper disables query retries for faster tests.
Call `resetTestProviders()` (done automatically in `afterEach` via `setupTests.ts`) to reset state between tests.

**QueryClient test data:**
```typescript
const queryClient = createTestQueryClient();
queryClient.setQueryData(payeeQueries.list().queryKey, payees);
```

**Location of mock files:**
- `packages/loot-core/src/mocks/` — server-side test helpers, data generators
- `packages/desktop-client/src/mocks.tsx` — React provider wrapper + test store
- `packages/desktop-client/src/mocks/` — additional mock modules
- `packages/loot-core/src/server/__mocks__/` — auto-resolved Vitest mocks

## Snapshots

**Used extensively in loot-core server tests:**
```typescript
expect(spreadsheet.getValue('g!foo')).toMatchSnapshot();
expect(await db.all('SELECT * FROM messages_crdt')).toMatchSnapshot();
```

**Snapshot locations:**
```
packages/api/__snapshots__/
packages/loot-core/src/server/__snapshots__/
packages/loot-core/src/shared/__snapshots__/
packages/loot-core/src/server/transactions/__snapshots__/
packages/loot-core/src/server/db/__snapshots__/
packages/loot-core/src/server/spreadsheet/__snapshots__/
```

Snapshots are committed to the repo. Update with `vitest --update-snapshots`.

## Coverage

**Requirements:** No coverage thresholds enforced (sync-server config explicitly sets `coverage.enabled: false`)

**View Coverage:**
```bash
# Not configured project-wide; add --coverage flag to vitest if needed
```

## E2E Test Patterns

**Playwright config** (`packages/desktop-client/playwright.config.ts`):
- Timeout: 60s per test, `retries: 1`
- `fullyParallel: true`, `workers: 4` on CI
- Base URL: `http://localhost:3001` (or `E2E_START_URL` env var)
- Expect timeout: 10s (increased from default 5s)
- Screenshot: `only-on-failure`
- VRT max diff: 5 pixels

**Test file structure:**
```typescript
import { expect, test } from './fixtures';  // custom fixtures, not @playwright/test directly
import { Navigation } from './page-models/navigation';
import { ConfigurationPage } from './page-models/configuration-page';

test.describe('Accounts', () => {
  let page: Page;
  let navigation: Navigation;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    navigation = new Navigation(page);
    await page.goto('/');
    await configurationPage.createTestFile();  // loads demo budget
  });

  test.afterEach(async () => {
    await page?.close();
  });

  test('creates a new account', async () => {
    accountPage = await navigation.createAccount({ name: 'New Account', balance: 100 });
    await expect(page).toMatchThemeScreenshots();  // VRT only when VRT=true
  });
});
```

**Page Model Pattern:**
Each page/modal has a class in `packages/desktop-client/e2e/page-models/`:
- `Navigation` — top-level navigation between pages
- `AccountPage`, `BudgetPage`, `SettingsPage`, etc. — page-specific interactions
- `CloseAccountModal`, `ScheduleEditModal` — modal interactions
- Mobile equivalents: `MobileAccountPage`, `MobileBudgetPage`, etc.

```typescript
// page-models/navigation.ts
export class Navigation {
  constructor(private readonly page: Page) {}

  async createAccount(entry: AccountEntry): Promise<AccountPage> {
    // ...returns AccountPage instance
  }
}
```

**Custom fixtures** (`packages/desktop-client/e2e/fixtures.ts`):
- Disables CSS animations globally in non-VRT runs (prevents timing flakes)
- Extends `browser` fixture to inject animation-disabling script via `page.addInitScript`
- Adds `toMatchThemeScreenshots` custom matcher (tests all three themes: auto/dark/midnight)

**Demo budget for E2E:**
Tests call `configurationPage.createTestFile()` which creates a pre-populated demo budget with realistic data. Prefer this over starting with an empty budget.

**React Aria workaround pattern (page models):**
```typescript
// Programmatic click to avoid DOM detachment flakes with React Aria buttons
async function clickReactAriaButton(locator: Locator): Promise<void> {
  await locator.evaluate((el: HTMLElement) => el.click());
}

// Native value setter for React-controlled inputs
async function fillReactInput(locator: Locator, value: string): Promise<void> {
  await locator.evaluate((el, val) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    // ...
  }, value);
}
```

## Property-Based Testing

`packages/loot-core/src/server/sync/sync.property.test.ts` uses `jsverify` for property-based testing of the CRDT sync algorithm. This is an isolated pattern not broadly used across the codebase.

## Test Types Summary

**Unit Tests:**
- Scope: Individual functions, utilities, business logic
- Location: Co-located with source (`arithmetic.test.ts` next to `arithmetic.ts`)
- Framework: Vitest, no DOM environment needed
- Mocking: Minimal; prefer real implementations

**Integration Tests:**
- Scope: Server handlers, database operations, sync logic
- Location: Co-located in `packages/loot-core/src/server/`
- Framework: Vitest with real in-memory SQLite via `global.emptyDatabase()`
- Setup: `packages/loot-core/src/mocks/setup.ts` wires global helpers and platform mocks

**Component Tests:**
- Scope: React component rendering and behavior
- Location: Co-located with component (`Balance.test.tsx` next to `Balance.tsx`)
- Framework: Vitest + jsdom + `@testing-library/react`
- Setup: `packages/desktop-client/src/setupTests.ts` (jest-dom matchers, AutoSizer mock)
- Providers: Wrap with `TestProviders` from `#mocks`

**E2E Tests:**
- Scope: Full user flows in a real browser
- Location: `packages/desktop-client/e2e/`
- Framework: Playwright, chromium only
- Pattern: Page model classes + `createTestFile()` demo budget

**Visual Regression Tests (VRT):**
- Scope: Screenshot comparison across themes (auto/dark/midnight)
- Location: Same E2E test files, but `toMatchThemeScreenshots()` only captures when `VRT=true`
- Snapshots: Stored in `*-snapshots/` directories next to test files
- Run in Docker for consistency: `yarn vrt:docker`

---

*Testing analysis: 2026-04-23*

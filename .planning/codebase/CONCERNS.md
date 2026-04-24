# Codebase Concerns

**Analysis Date:** 2025-02-12

## Tech Debt

**High volume of TODO/FIXME comments:**
- Issue: Over 100 TODO/FIXME/HACK comments scattered across the codebase, many in core logic.
- Files: `packages/loot-core/src/server/aql/compiler.ts`, `packages/loot-core/src/server/sync/index.ts`, `packages/crdt/src/crdt/merkle.ts`
- Impact: Accumulation of unaddressed edge cases, missing features, and technical debt in critical paths.
- Fix approach: Prioritize and track these comments as issues; schedule regular debt-reduction sprints.

**Non-serializable state in Redux:**
- Issue: Redux store has `serializableCheck: false` because it contains non-serializable state.
- Files: `packages/desktop-client/src/redux/store.ts`
- Impact: Breaks Redux devtools features (time-travel debugging), state persistence, and predictable state transitions.
- Fix approach: Refactor slices to only store serializable data; move complex objects to a separate cache or context if necessary.

**Large "God Components":**
- Issue: Components exceeding 2000-3000 lines, handling too many responsibilities.
- Files: `packages/desktop-client/src/components/transactions/TransactionsTable.tsx` (3,400+ lines), `packages/desktop-client/src/components/accounts/Account.tsx` (2,000+ lines)
- Impact: High maintenance cost, difficult to test, and prone to regressions.
- Fix approach: Decompose these components into smaller, focused functional components and hooks.

## Known Bugs

**Flaky Transactions Tests:**
- Symptoms: Tests for the main transactions table are marked as flaky and sometimes disabled.
- Files: `packages/desktop-client/src/components/transactions/TransactionsTable.test.tsx`
- Trigger: Unknown (non-deterministic test failures).
- Workaround: Some tests are currently commented out or marked with `@ts-expect-error TODO: fix me`.

## Security Considerations

**Sync Server Message Limits:**
- Risk: Potential for resource exhaustion or DoS if message limits are not strictly enforced or if clients can send excessively large payloads.
- Files: `packages/loot-core/src/server/sync/index.ts`
- Current mitigation: Basic checks; TODOs indicate a need for more formal limits.
- Recommendations: Implement strict payload size limits and rate limiting on the sync server.

**Blocking Authentication:**
- Risk: `bcrypt.compareSync` is used for password hashing, which blocks the event loop.
- Files: `packages/sync-server/src/account-db.js`
- Current mitigation: None (synchronous execution).
- Recommendations: Switch to `bcrypt.compare` (asynchronous) to avoid blocking the single-threaded server during authentication.

## Performance Bottlenecks

**AQL Compilation:**
- Problem: Complex queries might be compiled repeatedly.
- Files: `packages/loot-core/src/server/aql/compiler.ts`, `packages/desktop-client/src/queries/liveQuery.ts`
- Cause: Lack of pre-compilation or result caching for common queries.
- Improvement path: Implement a cache for compiled AQL queries to reduce overhead on the main thread/worker.

**Spreadsheet Dependency Graph:**
- Problem: Iterating through dependencies in the spreadsheet might become slow with large budgets.
- Files: `packages/loot-core/src/server/spreadsheet/spreadsheet.ts`
- Cause: Iterative approach to finding dependencies.
- Improvement path: Create an index of dependencies to avoid full iterations during updates.

## Fragile Areas

**CRDT Merkle Tree Syncing:**
- Files: `packages/crdt/src/crdt/merkle.ts`
- Why fragile: Core sync logic with known edge cases (e.g., fallback logic when trees don't match) and missing checks for account existence during syncing.
- Safe modification: Extensive testing with simulated sync conflicts and network failures.
- Test coverage: Exists but TODOs suggest gaps in edge case handling.

**AQL Compiler:**
- Files: `packages/loot-core/src/server/aql/compiler.ts`
- Why fragile: Manual SQL generation with complex join logic and state management issues (TODO: remove state from functions).
- Safe modification: Use the existing test suite and add regression tests for any changes to join logic.

## Test Coverage Gaps

**Mobile Budgeting:**
- What's not tested: Proper mocking of time-based functions in mobile E2E tests.
- Files: `packages/desktop-client/e2e/budget.mobile.test.ts`
- Risk: Regressions in mobile budgeting logic might go unnoticed.
- Priority: Medium

**Split Transactions & Payee Rules:**
- What's not tested: Comprehensive tests for split transaction rules and payee renaming.
- Files: `packages/loot-core/src/server/transactions/transaction-rules.test.ts`
- Risk: Critical data entry and automation logic might have unhandled edge cases.
- Priority: High

---

*Concerns audit: 2025-02-12*

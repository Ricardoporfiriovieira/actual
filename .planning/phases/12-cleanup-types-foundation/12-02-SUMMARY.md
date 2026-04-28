---
phase: 12-cleanup-types-foundation
plan: "02"
subsystem: ai-action-collector
tags: [tdd, types, sync-server, action-collector, infra]
dependency_graph:
  requires:
    - packages/loot-core/src/types/ai-actions.ts (PendingAction — from Plan 01)
  provides:
    - packages/sync-server/src/ai/action-collector.ts (ActionCollector class)
    - packages/sync-server/src/ai/action-collector.test.ts (4 unit tests)
  affects:
    - Phase 13 (imports ActionCollector for agent query path wiring)
    - Phase 15 (write-back tools call ActionCollector.add())
tech_stack:
  added: []
  patterns:
    - TDD (RED/GREEN) with explicit vitest imports
    - Named class export in sync-server/src/ai/
    - PendingAction import via @actual-app/core/types/ai-actions.js ESM path
key_files:
  created:
    - packages/sync-server/src/ai/action-collector.ts
    - packages/sync-server/src/ai/action-collector.test.ts
  modified:
    - packages/sync-server/migrations/20260425000000-ai-init.js (Rule 1 bug fix)
decisions:
  - "D-04 applied: Simple append-only class, no validation or deduplication (Phase 14 SAFE-01)"
  - "D-05 applied: Named export only, no clear() method, explicit vitest imports"
  - "T-12-04 mitigated: getAll() returns [...this.actions] shallow copy preventing caller mutation"
  - "Migration bug fixed: rewrote 20260425000000-ai-init.js from broken CommonJS db.run() to ESM getAccountDb().exec() pattern"
metrics:
  duration: ~8 minutes
  completed: "2026-04-28"
  tasks_completed: 1
  files_created: 2
  files_modified: 1
requirements_satisfied: [INFRA-02]
---

# Phase 12 Plan 02: ActionCollector Class Summary

**One-liner:** Append-only ActionCollector class with TDD (4 tests) accumulates PendingActions for Phase 13/15 wiring; pre-existing migration bug fixed as blocking deviation.

## What Was Built

### Task 1: ActionCollector class with unit tests (INFRA-02, TDD)

**RED phase** (`cccd8ae13`): Created `action-collector.test.ts` with 4 tests covering the full behavioral contract:
- Empty collector returns `[]`
- Single `add()` stores the action
- Multiple adds preserve insertion order
- `getAll()` returns a copy — mutating it does not affect the internal state

Tests failed as expected (module not found).

**GREEN phase** (`2a49962ae`): Created `action-collector.ts` with the `ActionCollector` class:

- Named export only (no `export default`)
- `add(action: PendingAction): void` appends to private `actions` array
- `getAll(): PendingAction[]` returns `[...this.actions]` — shallow copy per T-12-04 threat mitigation
- No `clear()` method (YAGNI per D-05)
- No validation or deduplication (Phase 14 SAFE-01 scope per D-04)
- Import: `import type { PendingAction } from '@actual-app/core/types/ai-actions.js'`

All 4 tests pass.

## Commits

| Phase | Task | Commit | Message |
|-------|------|--------|---------|
| RED   | Task 1 | cccd8ae13 | [AI] test(12-02): add failing ActionCollector tests (RED - INFRA-02) |
| GREEN | Task 1 | 2a49962ae | [AI] feat(12-02): implement ActionCollector class (GREEN - INFRA-02) |

## Verification Results

```
1. action-collector.ts exists: PASSED
2. action-collector.test.ts exists: PASSED
3. export class ActionCollector: PASSED
4. No export default: PASSED
5. PendingAction import: PASSED
6. Explicit vitest imports: PASSED
7. No clear() method: PASSED
8. All 4 ActionCollector tests: PASSED
9. yarn typecheck (sync-server): PASSED (pre-existing @actual-app/web error is unrelated)
10. yarn lint:fix: PASSED (0 errors on new files)
```

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed broken AI migration blocking all sync-server tests**

- **Found during:** RED phase test run — "No test files found" due to globalSetup crash
- **Issue:** `20260425000000-ai-init.js` used `exports.up = async function(db)` (CommonJS) with `db.run()` calls. The `migrate` library does not pass a db connection; correct pattern is `getAccountDb()`. All other sync-server migrations use the ESM `export async function up()` with `getAccountDb()` pattern.
- **Fix:** Rewrote migration to ESM format using `getAccountDb().exec()`. Also corrected the `user_id` foreign key reference from `auth(id)` to `users(id)` to match the actual schema.
- **Files modified:** `packages/sync-server/migrations/20260425000000-ai-init.js`
- **Commit:** cccd8ae13 (included in RED commit alongside test file)

### Pre-existing Failures (out of scope)

**manager.test.ts failure (1 test):** `AIWorkerManager > spawns a worker > drives the load+query handshake` — the `LOAD_BUDGET` message now includes a `data` field (`{ accounts, categories, transactions }`) that the test does not expect. This was pre-existing before Plan 02 and is not caused by our changes. Logged in deferred-items.

## TDD Gate Compliance

- RED gate: `cccd8ae13` — `test(12-02): add failing ActionCollector tests (RED)`
- GREEN gate: `2a49962ae` — `feat(12-02): implement ActionCollector class (GREEN)`
- REFACTOR gate: Not needed — implementation is minimal and already clean.

## Known Stubs

None. `ActionCollector` is fully implemented with real behavior. No placeholder values, no TODO markers, no hardcoded returns.

## Threat Flags

None. `ActionCollector` is a pure in-memory accumulator with no network endpoints, auth paths, or file access. T-12-04 (tamper via getAll mutation) is mitigated by the shallow copy implementation.

## Self-Check: PASSED

- [x] `packages/sync-server/src/ai/action-collector.ts` exists
- [x] `packages/sync-server/src/ai/action-collector.test.ts` exists
- [x] Commit `cccd8ae13` exists (RED)
- [x] Commit `2a49962ae` exists (GREEN)
- [x] All 4 ActionCollector tests pass
- [x] TypeScript compilation clean for sync-server
- [x] Lint passes on new files (0 errors)
- [x] No unexpected file deletions

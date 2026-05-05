---
phase: 22-rule-data-plumbing
plan: 02
subsystem: backend
tags: [typescript, ai, agent, worker, manager, pending-actions, rule-engine]

# Dependency graph
requires:
  - phase: 22-01
    provides: "AgentQueryResult and PendingAction types in @actual-app/core/types/ai-actions"
provides:
  - "processQuery() returning AgentQueryResult with response + pendingActions"
  - "BudgetPayload with rules: RuleEntity[] field"
  - "context.send rules-get case in worker thread"
  - "runQuery() typed as Promise<AgentQueryResult>"
  - "/ai/query HTTP response body includes pendingActions array"
affects:
  - 22-03-frontend-rule-ui
  - 23-rule-tools

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "ActionCollector instantiated per-query inside processQuery() — collector.getAll() returned as pendingActions"
    - "AgentQueryResult flows worker thread → manager → HTTP response without loss"
    - "resolve(value as AgentQueryResult) pattern for typed Promise resolution inside runWithTimeout"

key-files:
  created: []
  modified:
    - packages/sync-server/src/ai/agent.ts
    - packages/sync-server/src/ai/worker.ts
    - packages/sync-server/src/ai/manager.ts
    - packages/sync-server/src/app-ai.ts

key-decisions:
  - "D-07: resolve(value as AgentQueryResult) cast in runWithTimeout settle() — avoids rewriting the settle() function signature while satisfying TypeScript's Promise<AgentQueryResult> constraint"
  - "D-08: rules: [] in manager.ts budgetData default keeps the happy path working when no rules are supplied — extra payees/accountBalances keys in the literal are structurally compatible"

# Metrics
duration: 10min
completed: 2026-05-05
---

# Phase 22 Plan 02: Rule Data Plumbing Backend Pipeline Summary

**pendingActions pipeline wired end-to-end: agent.processQuery() returns AgentQueryResult; result threads through worker, manager, and HTTP handler**

## Performance

- **Duration:** ~10 min
- **Started:** 2026-05-05T11:35:00Z
- **Completed:** 2026-05-05T11:45:34Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- `agent.ts`: `processQuery()` now returns `Promise<AgentQueryResult>`; `ActionCollector` instantiated per-query; both return paths return `{ response, pendingActions: collector.getAll() }`
- `worker.ts`: `BudgetPayload` extended with `rules: RuleEntity[]`; `context.send` switch handles `rules-get` case; LOAD_BUDGET log includes rules count
- `manager.ts`: `AgentQueryResult` imported; `runQuery()` and `runWithTimeout()` return `Promise<AgentQueryResult>`; `budgetData` default includes `rules: []`; `resolve()` cast to `AgentQueryResult` to satisfy Promise type
- `app-ai.ts`: `AgentQueryResult` imported; string-extraction fallback block fully removed; `/ai/query` response now sends `{ response, pendingActions }` — frontend will receive the array on every query response

## Task Commits

Each task committed atomically:

1. **Task 1: agent.ts — processQuery returns AgentQueryResult; add ActionCollector** - `37dac941a` (feat)
2. **Task 2: worker.ts + manager.ts + app-ai.ts — thread AgentQueryResult through pipeline** - `f0444c3a7` (feat)

## Files Created/Modified

- `packages/sync-server/src/ai/agent.ts` — Added `AgentQueryResult` and `ActionCollector` imports; changed `processQuery()` return type and both return paths
- `packages/sync-server/src/ai/worker.ts` — Added `RuleEntity` import; `rules` field in `BudgetPayload`; `rules-get` case in `context.send`; updated log message
- `packages/sync-server/src/ai/manager.ts` — Added `AgentQueryResult` import; `rules: []` in default; tightened `runQuery()` and `runWithTimeout()` return types; cast in `resolve()`
- `packages/sync-server/src/app-ai.ts` — Added `AgentQueryResult` import; removed 15-line string-extraction fallback; response body includes `pendingActions`

## Decisions Made

- Used `resolve(value as AgentQueryResult)` cast inside the `settle()` helper rather than rewriting `settle()` with a generic type parameter — minimal change, TypeScript satisfied, behavior unchanged
- Extra fields (`payees`, `accountBalances`) in `manager.ts` `budgetData` default object were left as-is — they don't appear in `BudgetPayload` but TypeScript allows extra properties in object literals assigned via `??` and the typecheck passes clean

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] TypeScript error: resolve(unknown) not assignable to AgentQueryResult**
- **Found during:** Task 2 typecheck
- **Issue:** `runWithTimeout`'s internal `settle()` function uses `value: unknown` parameter and calls `resolve(value)`. Changing `runWithTimeout` return type to `Promise<AgentQueryResult>` meant TypeScript rejected the `resolve(value)` call.
- **Fix:** Added `as AgentQueryResult` cast: `resolve(value as AgentQueryResult)`. The value is always `message.result` from the `QUERY_RESULT` worker message, which by inference from Task 1 is `AgentQueryResult`. The cast is correct at runtime.
- **Files modified:** `packages/sync-server/src/ai/manager.ts`
- **Commit:** `f0444c3a7` (included in Task 2 commit)

## Known Stubs

None — `pendingActions` is always an array (may be empty when no tools call `collector.add()`, which is expected; Phase 23 tools will populate it).

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: information_disclosure | packages/sync-server/src/app-ai.ts | /ai/query response now exposes pendingActions array — handled by T-22-02 in plan threat model: actions are server-generated, not echoed from request input; frontend confirmation gate (Plan 03) required before execution |

## Issues Encountered

None beyond the Rule 1 auto-fix above.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Phase 22 Plan 03 (frontend rule UI) can now consume `pendingActions` from `/ai/query` responses
- Phase 23 rule tools can call `collector.add({ type: 'create_rule', ... })` and `collector.add({ type: 'update_rule', ... })` — the pipeline to deliver them to the frontend is fully in place

---
*Phase: 22-rule-data-plumbing*
*Completed: 2026-05-05*

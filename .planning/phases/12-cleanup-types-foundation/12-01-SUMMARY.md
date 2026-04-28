---
phase: 12-cleanup-types-foundation
plan: "01"
subsystem: ai-types
tags: [types, cleanup, loot-core, sync-server]
dependency_graph:
  requires: []
  provides:
    - packages/loot-core/src/types/ai-actions.ts (PendingAction discriminated union, AgentQueryResult)
    - packages/sync-server/src/ai/tools/index.ts (clean — no categorize_transactions_auto)
    - packages/sync-server/src/ai/agent.ts (clean — no categorize_transactions_auto import/registration)
  affects:
    - packages/sync-server/src/ai/agent.ts (tool registry)
    - Phases 13-15 (consume PendingAction, AgentQueryResult)
tech_stack:
  added: []
  patterns:
    - Types-only file in loot-core/src/types/ with named exports
    - Import pattern: import type { X } from '@actual-app/core/types/ai-actions'
key_files:
  created:
    - packages/loot-core/src/types/ai-actions.ts
  modified: []
decisions:
  - "D-01: Hard delete categorize_transactions_auto from both tools/index.ts and agent.ts (was already applied in base commit 4955c330a)"
  - "D-02: Full PendingAction discriminated union defined now (CategorizeTransactionAction + CreateRuleAction) to unblock Phases 13-15"
  - "D-03: File lives in loot-core/src/types/, imported via @actual-app/core/types/ai-actions (same pattern as handlers)"
metrics:
  duration: ~5 minutes
  completed: "2026-04-28"
  tasks_completed: 2
  files_created: 1
  files_modified: 0
requirements_satisfied: [TOOL-02, INFRA-01]
---

# Phase 12 Plan 01: Cleanup & Types Foundation Summary

**One-liner:** PendingAction discriminated union and AgentQueryResult types created in loot-core; categorize_transactions_auto duplicate tool deleted from sync-server.

## What Was Built

### Task 1: Hard-delete categorize_transactions_auto (TOOL-02)

The `categorize_transactions_auto` function was already absent from both `packages/sync-server/src/ai/tools/index.ts` and `packages/sync-server/src/ai/agent.ts` at the worktree base commit (`4955c330a`). All acceptance criteria were verified as already satisfied:

- No `categorize_transactions_auto` in tools/index.ts — confirmed
- No `categorize_transactions_auto` in agent.ts — confirmed  
- `DynamicStructuredTool` count = 5 (1 import + 4 registrations) — confirmed
- `classify_transaction` still present — confirmed

No new commit was needed for Task 1 since the base commit already contained the deletion.

### Task 2: Create ai-actions.ts with PendingAction types (INFRA-01)

Created `packages/loot-core/src/types/ai-actions.ts` with the complete type contract:

- `CategorizeTransactionAction` — transactionId + categoryId fields
- `CreateRuleAction` — full rule shape (payee-based, single condition, single action)
- `PendingAction` — discriminated union of the two action types
- `AgentQueryResult` — response string + pendingActions array

File is types-only: no imports, no runtime code, no default exports. Follows the established loot-core types pattern. Importable by sync-server via `import type { PendingAction } from '@actual-app/core/types/ai-actions'`.

## Commits

| Task | Commit | Message |
|------|--------|---------|
| Task 1 (pre-applied) | 4955c330a | Already in base commit |
| Task 2 | 3fd12d8aa | [AI] feat(12-01): create ai-actions.ts with PendingAction discriminated union (INFRA-01) |

## Verification Results

```
1. categorize_transactions_auto: PASSED — not found in sync-server/ai/
2. Four type exports: PASSED — CategorizeTransactionAction, CreateRuleAction, PendingAction, AgentQueryResult
3. DynamicStructuredTool count: 5 (1 import + 4 registrations)
4. classify_transaction: PASSED — still present in agent.ts
5. yarn typecheck: PASSED — no new errors (3 success, 7 skipped)
6. yarn lint:fix: PASSED — new file has 0 warnings and 0 errors
```

## Deviations from Plan

### Pre-applied Base State (informational, not a deviation)

**Task 1 was already complete in the base commit.** The plan described deleting `categorize_transactions_auto` from two files, but the worktree base commit (`4955c330a`) already had this deletion applied. This is consistent with prior AI work on the branch — the function was removed before Phase 12 plans were created. All acceptance criteria were verified as satisfied. No code was modified for Task 1, and no separate commit was needed.

This is not a deviation from requirements (TOOL-02 is satisfied) but is noted for transparency about execution flow.

## Known Stubs

None. The types file defines all four types completely and fully. No placeholder values or TODO markers.

## Threat Flags

None. New file is types-only with no runtime code, network endpoints, or auth paths.

## Self-Check: PASSED

- [x] `packages/loot-core/src/types/ai-actions.ts` exists
- [x] Commit `3fd12d8aa` exists in git log
- [x] `categorize_transactions_auto` absent from both sync-server files
- [x] TypeScript compilation passes (0 new errors)
- [x] Lint passes on new file (0 warnings, 0 errors)

# Phase 12: Cleanup & Types Foundation - Context

**Gathered:** 2026-04-26
**Status:** Ready for planning

<domain>
## Phase Boundary

Remove the `categorize_transactions_auto` duplicate tool, define the `PendingAction` discriminated union and `AgentQueryResult` types in loot-core, and create the `ActionCollector` class with basic unit tests in sync-server. No new agent capabilities, no backend wiring — this is pure infrastructure cleanup and type scaffolding that Phases 13–15 build on.

</domain>

<decisions>
## Implementation Decisions

### TOOL-02: Remove categorize_transactions_auto

- **D-01: Hard delete from both files.** Remove the `categorize_transactions_auto` function body entirely from `packages/sync-server/src/ai/tools/index.ts` and remove its import and `DynamicStructuredTool` registration block from `packages/sync-server/src/ai/agent.ts`. Dead code is worse than no code. TOOL-02 says "removed" — that means gone.

### INFRA-01: PendingAction and AgentQueryResult Types

- **D-02: Define both variants fully now.** Phase 13 needs `AgentQueryResult`, and Phase 14 needs the full discriminated union for frontend UUID validation. Define precisely:

```typescript
// packages/loot-core/src/types/ai-actions.ts

export type CategorizeTransactionAction = {
  type: 'categorize_transaction';
  transactionId: string;
  categoryId: string;
};

export type CreateRuleAction = {
  type: 'create_rule';
  rule: {
    stage: null;
    conditionsOp: 'and';
    conditions: Array<{
      field: 'payee';
      op: 'is';
      value: string; // payee UUID
    }>;
    actions: Array<{
      field: 'category';
      op: 'set';
      value: string; // category UUID
    }>;
  };
};

export type PendingAction = CategorizeTransactionAction | CreateRuleAction;

export type AgentQueryResult = {
  response: string;
  pendingActions: PendingAction[];
};
```

- **D-03: File lives in loot-core types, imported by sync-server via `@actual-app/core/types/ai-actions`.** This follows the existing pattern (`import type { Handlers } from '@actual-app/core/types/handlers'` in worker.ts). No barrel re-export needed — direct path import.

### INFRA-02: ActionCollector Class

- **D-04: Simple append-only class — no validation, no deduplication.** Phase 12 success criteria says "basic add/getAll behavior". Frontend UUID validation is Phase 14 (SAFE-01). Keep `ActionCollector` dumb:

```typescript
// packages/sync-server/src/ai/action-collector.ts
import type { PendingAction } from '@actual-app/core/types/ai-actions.js';

export class ActionCollector {
  private actions: PendingAction[] = [];

  add(action: PendingAction): void {
    this.actions.push(action);
  }

  getAll(): PendingAction[] {
    return [...this.actions];
  }
}
```

- **D-05: Unit test file co-located at `packages/sync-server/src/ai/action-collector.test.ts`.** Matches the `manager.test.ts` pattern in the same directory. Tests use vitest (`describe`, `it`, `expect` from `'vitest'`). Cover: empty collector returns `[]`, single add, multiple adds, getAll returns a copy (not the internal reference).

### Claude's Discretion

- Whether `getAll()` returns a shallow copy or the internal array — either is fine; a shallow copy via `[...this.actions]` is slightly safer and is the default above
- Whether to export `ActionCollector` as a named export or default export — use named export (project convention)
- Whether to include a `clear()` method for future use — omit; YAGNI for Phase 12

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Files to Modify (TOOL-02)

- `packages/sync-server/src/ai/tools/index.ts` — Contains `categorize_transactions_auto` at line 81; full function to be deleted
- `packages/sync-server/src/ai/agent.ts` — Imports `categorize_transactions_auto` at line 9; registers it as `DynamicStructuredTool` at lines 67–76; both to be removed

### Files to Create (INFRA-01, INFRA-02)

- `packages/loot-core/src/types/ai-actions.ts` — New file; exports `PendingAction`, `CategorizeTransactionAction`, `CreateRuleAction`, `AgentQueryResult`
- `packages/sync-server/src/ai/action-collector.ts` — New file; exports `ActionCollector` class
- `packages/sync-server/src/ai/action-collector.test.ts` — New vitest test file

### Type Import Pattern Reference

- `packages/sync-server/src/ai/worker.ts` — Shows how sync-server imports loot-core types (e.g., `import type { Handlers } from '@actual-app/core/types/handlers'`); use the same pattern for `ai-actions`

### Test Pattern Reference

- `packages/sync-server/src/ai/manager.test.ts` — Existing vitest test in the same directory; use as structural reference for imports and describe/it/expect pattern

### Requirements

- `.planning/REQUIREMENTS.md` — TOOL-02, INFRA-01, INFRA-02 (success criteria for this phase)
- `.planning/ROADMAP.md` — Phase 12 success criteria; Phase 15 success criteria (defines the create_rule shape that the type must support)

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `packages/sync-server/src/ai/worker.ts` — Already imports loot-core types (`AccountEntity`, `CategoryEntity`, `TransactionEntity`) using `@actual-app/core/types/*`; `ActionCollector` import will follow the same pattern
- `packages/sync-server/src/ai/manager.test.ts` — Vitest test boilerplate to copy for `action-collector.test.ts`

### Established Patterns

- Type imports in sync-server: `import type { X } from '@actual-app/core/types/Y'` (no `.js` extension on type-only imports in some files; check tsconfig)
- Named exports throughout `tools/index.ts` — `ActionCollector` should also be a named export
- Vitest globals are NOT auto-imported in sync-server tests; `manager.test.ts` imports `{ describe, expect, it, vi }` explicitly from `'vitest'`

### Integration Points

- `agent.ts` tool registration block (lines ~55–80): the `categorize_transactions_auto` DynamicStructuredTool block to remove is between `classify_transaction` and the closing `]` of the tools array
- `loot-core/src/types/` directory: no existing AI types — `ai-actions.ts` is a new file; no barrel update needed for Phase 12 (Phase 13 will import directly)

</code_context>

<specifics>
## Specific Ideas

- The `create_rule` type shape is derived directly from ROADMAP.md Phase 15 success criteria (SC-3): `{ stage: null, conditionsOp: 'and', conditions: [payee is <uuid>], actions: [set category <uuid>] }` — typing it now means Phase 15 implementation is type-checked from day one
- `getAll()` returns a copy so callers can't mutate the collector's internal array between calls

</specifics>

<deferred>
## Deferred Ideas

- `clear()` method on ActionCollector — not needed until multi-turn stateful sessions (explicitly out of scope)
- Action deduplication logic — belongs in Phase 14 frontend validation (SAFE-01), not in the server-side collector
- Full loot-core rule engine types (`RuleEntity`, `ConditionEntity`) — relevant for Phase 15 research, not Phase 12

</deferred>

---

_Phase: 12-cleanup-types-foundation_
_Context gathered: 2026-04-26_

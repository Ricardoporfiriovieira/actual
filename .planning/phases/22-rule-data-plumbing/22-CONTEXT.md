# Phase 22: Rule Data Plumbing - Context

**Gathered:** 2026-05-04
**Status:** Ready for planning

<domain>
## Phase Boundary

Wire rules into the agent's in-memory data context, extend PendingAction types for rule mutations, and build the complete pendingActions pipeline end-to-end (HTTP response → AgentSidebar → inline confirmation → loot-core execution). This phase intentionally covers the pendingActions infrastructure that Phases 13-15 deferred — since Phases 13-15 have not been implemented, Phase 22 must include that plumbing as part of its scope.

Phase 23 adds the rule management tools that populate pendingActions. Phase 22 only wires the data flows and types so those tools have infrastructure to land on.

</domain>

<decisions>
## Implementation Decisions

### RULE-DATA-01: Rules in Worker Context

- **D-01:** Add `rules: RuleEntity[]` to `BudgetPayload` in `worker.ts`. Add `'rules-get': return budgetData.rules as any` to the `context.send` switch. The switch already handles `'accounts-get'`, `'get-categories'`, and `'query'` — `rules-get` follows the same pattern.
- **D-02:** AgentSidebar adds `send('rules-get')` to the existing `Promise.all` data fetch. Include the result as `rules` in the `budgetData` object sent to `/ai/query`. The `BudgetPayload` type update is required for TypeScript to accept it in manager.ts.
- **D-03:** Worker `LOAD_BUDGET` handler already calls `store.set('budget', message.data)` — no structural change needed there; the rules just ride along in the payload.

### RULE-TYPES-01: PendingAction Type Widening

- **D-04:** Replace the existing narrow `CreateRuleAction` with the full `NewRuleEntity`-compatible structure. Import `RuleConditionEntity` and `RuleActionEntity` from `@actual-app/core/types/models/rule` and use them directly:

```typescript
export type CreateRuleAction = {
  type: 'create_rule';
  rule: NewRuleEntity; // stage, conditionsOp, conditions, actions — full union types
};
```

Import `NewRuleEntity` from `@actual-app/core/types/models/rule` rather than re-defining the shape. This avoids drift if the rule model evolves.

- **D-05:** Add `UpdateRuleAction` with actions-only changes (not a generic `Partial<NewRuleEntity>`):

```typescript
export type UpdateRuleAction = {
  type: 'update_rule';
  ruleId: string;
  actions: RuleActionEntity[]; // only action changes — matches RULE-04 intent
};
```

- **D-06:** Update `PendingAction` union to include the new variant:
  ```typescript
  export type PendingAction =
    | CategorizeTransactionAction
    | CreateRuleAction
    | UpdateRuleAction;
  ```

### RULE-TYPES-01 + Phase 13 plumbing: Full pendingActions Pipeline

Phase 13 (Backend PendingActions Plumbing) was not implemented. Phase 22 must include this wiring so SC3 (AgentSidebar executes rule mutations after confirmation) is testable.

- **D-07:** Update `agent.ts` `processQuery()` to return `AgentQueryResult`:
  - Instantiate `ActionCollector` at the start of `processQuery()`
  - Pass `collector` to tools that need it (currently none — tools call `collector.add()` when Phase 23 adds them)
  - After the loop finishes, return `{ response: finalOutput, pendingActions: collector.getAll() }`
  - Return type changes from implicit to `Promise<AgentQueryResult>`

- **D-08:** Worker `QUERY_AGENT` handler: `processQuery()` now returns `AgentQueryResult`. The worker sends the full result: `send({ type: 'QUERY_RESULT', result })` — same message shape, result is now typed as `AgentQueryResult` instead of a raw string.

- **D-09:** `manager.ts` `runQuery()` return type changes to `Promise<AgentQueryResult>` (was `Promise<unknown>`). The manager already resolves with the worker's `QUERY_RESULT.result` — no structural change, just the type tightening.

- **D-10:** `app-ai.ts` `/ai/query` handler: after `await aiWorkerManager.runQuery(...)`, cast to `AgentQueryResult` and destructure `{ response, pendingActions }`. Response body becomes `{ response, pendingActions }`. Existing string extraction fallback logic is removed — if the agent returns `AgentQueryResult`, the response field is always a string.

### RULE-FE-01: AgentSidebar Confirmation Gate

- **D-11:** Confirmation UX = inline confirmation strip in the chat. When the response includes `pendingActions.length > 0`, AgentSidebar renders a confirmation strip below the agent message:
  - A summary list of each pending action in plain language (e.g., "Create rule: payee Nubank → category Credit Card Payment", "Update rule #abc123 — new actions: ...")
  - "Confirm" and "Cancel" buttons
  - While confirming: buttons disabled, show brief "Applying..." text
  - On cancel: dismiss strip, keep chat intact, no mutations applied

- **D-12:** Confirmation gate state lives in AgentSidebar component state. A `pendingActions` state variable holds the current batch waiting for confirmation. It is cleared on confirm, on cancel, and before each new query.

- **D-13:** AgentSidebar execution cases (on confirm):

  ```typescript
  for (const action of pendingActions) {
    if (action.type === 'categorize_transaction') {
      await send('transaction-update', {
        id: action.transactionId,
        category: action.categoryId,
      });
    } else if (action.type === 'create_rule') {
      await send('rule-add', action.rule);
    } else if (action.type === 'update_rule') {
      await send('rule-update', { id: action.ruleId, actions: action.actions });
    }
  }
  ```

  No UUID pre-validation (Phase 14 adds that). Errors from send() are caught and surfaced as a chat message.

- **D-14:** After confirm execution, show a success/error message in chat (e.g., "Changes applied." or "Error: [message]"). Re-enable chat input.

### Claude's Discretion

- Exact plain-language rendering of pending action summaries (e.g., whether to truncate long payee names, how to label update_rule actions)
- Whether to batch all `categorize_transaction` actions into one `transactions-batch-update` call or execute them one by one — use batch for categorization (safer, matches existing pattern in STATE.md)
- How to handle `rule-update` send signature — check if loot-core expects `{ id, actions }` or the full `RuleEntity`; read `packages/loot-core/src/server/rules/app.ts:updateRule` signature before implementing

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Types to Modify (RULE-TYPES-01)

- `packages/loot-core/src/types/ai-actions.ts` — Current narrow `CreateRuleAction`; add `UpdateRuleAction`; widen union
- `packages/loot-core/src/types/models/rule.ts` — `NewRuleEntity`, `RuleEntity`, `RuleConditionEntity`, `RuleActionEntity` — import these into `ai-actions.ts`
- `packages/loot-core/src/types/handlers.ts` — Includes `RulesHandlers`, which gives `context.send('rules-get')` its type; already type-valid, no change needed

### Files to Modify (RULE-DATA-01)

- `packages/sync-server/src/ai/worker.ts` — `BudgetPayload` type (add `rules`), `context.send` switch (add `rules-get` case)
- `packages/sync-server/src/ai/manager.ts` — Return type `Promise<AgentQueryResult>`, default `budgetData` `rules: []`
- `packages/sync-server/src/app-ai.ts` — `/ai/query` response shape; include `pendingActions` in body
- `packages/sync-server/src/ai/agent.ts` — `processQuery()` return type changes to `AgentQueryResult`; instantiate `ActionCollector`; return `collector.getAll()`
- `packages/desktop-client/src/components/sidebar/AgentSidebar.tsx` — Add `rules-get` fetch; include rules in `budgetData`; read `pendingActions` from response; add confirmation strip UI + execution

### Existing Infrastructure (INFRA Phase 12)

- `packages/sync-server/src/ai/action-collector.ts` — `ActionCollector` class (created in Phase 12); `processQuery()` will instantiate this
- `packages/loot-core/src/server/rules/app.ts` — `addRule`, `updateRule` implementations; check `updateRule` signature before calling `send('rule-update', ...)`

### Pattern References

- `packages/desktop-client/src/components/ManageRules.tsx:179` — Shows `send('rules-get')` usage and return type
- `packages/desktop-client/src/components/rules/RuleEditor.tsx:1265` — Shows `send('rule-add', rule)` and `send('rule-update', rule)` usage

### Requirements

- `.planning/REQUIREMENTS.md` — RULE-DATA-01, RULE-TYPES-01, RULE-FE-01 (Phase 22 requirements)
- `.planning/ROADMAP.md` — Phase 22 success criteria; Phase 23 dependencies

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `ActionCollector` (`packages/sync-server/src/ai/action-collector.ts`) — Created in Phase 12; `processQuery()` instantiates this and calls `getAll()` at the end
- `send('rules-get')` — Already works in desktop-client (see ManageRules.tsx); same call works in AgentSidebar
- `context.send` in `worker.ts` — Switch-case pattern for in-memory budget data access; `rules-get` adds one case

### Established Patterns

- **BudgetPayload expansion**: `transactions`, `accounts`, `categories` are already there — `rules` follows the same pattern; all four fields are arrays of entity types
- **AgentSidebar data fetching**: `Promise.all([...send() calls...])` — add `send('rules-get')` to the existing spread
- **Worker context.send switch**: each case returns a slice of the budget store — `rules-get` returns `budgetData.rules`
- **Import pattern in sync-server**: `import type { RuleEntity } from '@actual-app/core/types/models/rule'` (follows how `AccountEntity`, `CategoryEntity` etc. are imported in worker.ts)

### Integration Points

- `app-ai.ts /ai/query` → `manager.runQuery()` → worker `QUERY_AGENT` → `agent.processQuery()` — the return value propagates back up this chain; changing `processQuery()` return type cascades through all four layers
- AgentSidebar `budgetData` object is sent as JSON in the POST body → received by `app-ai.ts` as `req.body.budgetData` → passed to manager → worker `LOAD_BUDGET` → `store.set('budget', ...)` — adding `rules` here requires updating all five points

</code_context>

<specifics>
## Specific Ideas

- The `create_rule` type should import `NewRuleEntity` directly (not copy the shape) to stay in sync with the rule model as it evolves
- `UpdateRuleAction` is actions-only because RULE-04 specifies "accepts ruleId and updated actions" — stage and conditions changes are not in scope for Phase 23's update_rule tool
- Phase 14 will add UUID pre-validation before execution; Phase 22 does NOT include that — errors from `send('rule-add', ...)` are caught and surfaced as chat messages only

</specifics>

<deferred>
## Deferred Ideas

- UUID pre-validation (SAFE-01) before rule execution — belongs in Phase 14 when the confirmation modal gets upgraded
- Full confirmation modal upgrade (SAFE-02) — Phase 14 will enhance what Phase 22 builds; Phase 22's inline strip is the foundation
- `isApplying` state that disables the full sidebar during write-back (INFRA-05) — Phase 14
- Batching `categorize_transaction` pendingActions into `transactions-batch-update` — Phase 22 scope only adds `create_rule` and `update_rule` execution; if `categorize_transaction` wiring is complex, defer to Phase 15

</deferred>

---

_Phase: 22-rule-data-plumbing_
_Context gathered: 2026-05-04_

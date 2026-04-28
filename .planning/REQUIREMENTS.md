# Requirements: v1.4 Agent Write-Back & Categorization

## Milestone v1.4 Requirements

### Infrastructure

- [x] **INFRA-01**: `PendingAction` discriminated union type and `AgentQueryResult` type defined in `packages/loot-core/src/types/ai-actions.ts`
- [x] **INFRA-02**: `ActionCollector` class created; instantiated per-query in worker `QUERY_AGENT` handler and threaded through agent to write-back tools
- [ ] **INFRA-03**: Agent's `processQuery()` accepts an `ActionCollector` and returns `AgentQueryResult { response, pendingActions }`
- [ ] **INFRA-04**: Worker, manager, and `app-ai.ts` updated so `pendingActions` flows from agent result to HTTP response body
- [ ] **INFRA-05**: Frontend `AgentSidebar` receives `pendingActions` from HTTP response and executes each via loot-core `send()`

### Tools

- [ ] **TOOL-01**: `get_uncategorized_transactions` returns all transactions where `category` is `null` or `undefined` (fix current null/undefined filter bug)
- [x] **TOOL-02**: `categorize_transactions_auto` removed from `tools/index.ts` and unregistered from `agent.ts` (duplicate of `classify_transaction` with wrong parameter name)
- [ ] **TOOL-03**: `apply_category_to_transaction` tool queues a `{ type: 'categorize_transaction', transactionId, categoryId }` pendingAction; resolves payee and category names to UUIDs from in-memory budget data
- [ ] **TOOL-04**: `create_categorization_rule` tool queues a `{ type: 'create_rule', rule: { stage: null, conditionsOp: 'and', conditions: [payee is <uuid>], actions: [set category <uuid>] } }` pendingAction

### Safety Controls

- [ ] **SAFE-01**: Frontend validates `categoryId` and `transactionId` in every pendingAction against `budgetData` before calling `send()`; invalid IDs surface a human-readable error message
- [ ] **SAFE-02**: Confirmation modal displayed when `pendingActions.length > 0`; shows each proposed change (date, payee name, current category → proposed category); mutations applied only after user confirms
- [ ] **SAFE-03**: `isApplying` state flag added to `AgentSidebar`; input disabled during write-back phase; budget data re-fetched after all mutations complete before re-enabling input

### System Prompt

- [ ] **PROMPT-01**: System prompt updated with full categorization workflow instructions: list uncategorized → group by payee → suggest categories → wait for user confirmation → apply via tools → offer to create rules for each payee

## Future Requirements (Deferred)

- Duplicate rule detection before `create_categorization_rule` (check `getRulesForPayee()` first)
- Batch historical categorization via `rule-apply-actions` after rule creation
- `isApproximately` / `imported_payee contains` matching for Pluggy raw bank names
- Dry-run preview using `rules-run` before applying rules

## Out of Scope

- Server-side mutations via `context.send()` — E2EE constraint; server never accesses budget SQLite
- `learnCategories: true` auto-rule inference — agent creates explicit rules intentionally
- Multi-turn stateful confirmation sessions — frontend modal achieves safety without server session state
- Full transactional undo groups — `transactions-batch-update` atomicity is sufficient for v1.4

## Traceability

| Requirement | Phase    | Status  |
| ----------- | -------- | ------- |
| INFRA-01    | Phase 12 | Complete |
| INFRA-02    | Phase 12 | Complete |
| INFRA-03    | Phase 13 | Pending |
| INFRA-04    | Phase 13 | Pending |
| INFRA-05    | Phase 14 | Pending |
| TOOL-01     | Phase 15 | Pending |
| TOOL-02     | Phase 12 | Complete |
| TOOL-03     | Phase 15 | Pending |
| TOOL-04     | Phase 15 | Pending |
| SAFE-01     | Phase 14 | Pending |
| SAFE-02     | Phase 14 | Pending |
| SAFE-03     | Phase 14 | Pending |
| PROMPT-01   | Phase 15 | Pending |

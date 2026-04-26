# Research Summary: Agent Write-Back & Categorization (v1.4)

**Researched:** 2026-04-26
**Overall confidence:** HIGH — all findings from direct source inspection

## Executive Summary

The AI agent currently has write-back tools (`classify_transaction`, `categorize_transactions_auto`) that silently no-op — the worker's `context.send()` stub discards all mutation calls. The `pendingActions` pattern (backend accumulates actions, returns them in response, frontend executes via loot-core `send()`) is the correct and only viable architecture: the server never has access to the budget's SQLite file (E2EE constraint).

The loot-core rule engine is well-designed and ready to use. `rule-add` creates payee→category rules via a clean IPC call. `transaction-update` (single) and `transactions-batch-update` (batch) update categories. Both are available in-browser via `send()`.

## Key Findings

**Stack additions needed:**

- New types file: `packages/loot-core/src/types/ai-actions.ts` — `PendingAction` union, `AgentQueryResult`
- New class: `packages/sync-server/src/ai/action-collector.ts` — per-query action accumulator
- No new npm dependencies required

**Critical APIs discovered:**

- `send('transaction-update', { id, category })` — single transaction categorization
- `send('transactions-batch-update', { updated: [...] })` — batch (prefer for >1 transaction)
- `send('rule-add', { stage: null, conditionsOp: 'and', conditions: [...], actions: [...] })` — create rule
  - Returns `{ id, ...rule }` on success or `{ error: {...} }` on validation failure
- Rule `payee` condition value **must be a UUID** — names fail silently
- `AgentSidebar.tsx` already imports `send` at line 7 — no new import needed

**Feature table stakes:**

- Fix `get_uncategorized_transactions` filter (null/undefined check)
- `apply_category_to_transaction` via pendingActions
- `create_categorization_rule` via pendingActions
- UUID resolution before queuing any action
- User confirmation before mutations (system prompt + frontend modal)

**Watch Out For:**

- **Silent no-op writes** — remove dead `context.send('transaction-update', ...)` from both write-back tools
- **Hallucinated UUIDs** — validate categoryId and transactionId in frontend before applying
- **Partial batch failure** — use `transactions-batch-update` for atomicity
- **Stale data on follow-up query** — add `isApplying` state, re-fetch after mutations
- **Duplicate tools** — delete `categorize_transactions_auto`, keep only `classify_transaction`
- **app-ai.ts normalization bug** — current `output/text/content` chain will stringify `AgentQueryResult` if not updated; fix with `typeof raw?.response === 'string'` check first

## Implications for Roadmap

**Forced build order (dependency chain):**

1. **Clean up duplicate tool** (`categorize_transactions_auto` removal) — zero-risk
2. **Shared types** (`ai-actions.ts`, `ActionCollector`) — foundation for everything
3. **Backend plumbing** (tools → agent → worker → manager → app-ai) — pendingActions path
4. **Frontend consumption** (AgentSidebar: validation + confirmation modal + `applyPendingAction`) — safety gates MUST be built before first mutation
5. **New tools** (`get_uncategorized_transactions` fix, `create_categorization_rule`) — after plumbing is live
6. **System prompt update** — categorization workflow instructions

**Phase ordering rationale:**

- Safety gates (confirmation modal, UUID validation) must exist before any mutation can reach loot-core
- The pendingActions plumbing is a prerequisite for all write-back features
- Tool fixes are blocked on plumbing being in place

## Confidence Assessment

| Area         | Confidence | Notes                                                              |
| ------------ | ---------- | ------------------------------------------------------------------ |
| Stack        | HIGH       | All APIs verified from source; no guessing                         |
| Features     | HIGH       | Rule engine well-designed, types fully documented in source        |
| Architecture | HIGH       | Data flow fully traced; change points identified with line numbers |
| Pitfalls     | HIGH       | Pre-existing bugs confirmed from source code                       |

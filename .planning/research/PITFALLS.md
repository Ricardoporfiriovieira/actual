# Pitfalls Research: Agent Write-Back

**Project:** v1.4 Agent Write-Back & Categorization
**Researched:** 2026-04-26

## Critical Pitfalls (must address in v1.4)

### 1. Worker context.send() silently drops all write calls (pre-existing bug)

**Pitfall:** Both `classify_transaction` and `categorize_transactions_auto` in `tools/index.ts` (lines 85-89 and 131-137) call `context.send('transaction-update', ...)` and return `{ success: true }`. Worker stub (worker.ts:58-67) has no `transaction-update` case — falls through to `return [] as any`. Every write reports success but nothing is written.

**Prevention:** Remove dead `context.send('transaction-update', ...)` from both tools. Replace with `context.collector?.add(...)` using the `pendingActions` pattern.

---

### 2. No validation that categoryId/transactionId exist before mutating

**Pitfall:** Hallucinated or stale UUIDs are silently written as orphaned foreign keys. SQLite foreign keys are disabled in loot-core (db/index.ts — `PRAGMA foreign_keys` commented out). No layer validates existence.

**Prevention:** In the frontend `applyPendingAction()` handler, validate every `categoryId` against `budgetData.categories` and every `transactionId` against known transactions. Reject actions with unresolvable IDs and surface a human-readable error.

---

### 3. Partial failure in batch with no rollback

**Pitfall:** N individual `send('transaction-update', ...)` calls have N independent failure points. `transaction-update` has no `undoable` wrapper (unlike `rule-update`). Partial batch leaves data in inconsistent state.

**Prevention:** Use `send('transactions-batch-update', { updated: [...] })` for all categorization actions — single `batchMessages()` call, atomic. For rule creation (single action), implement stop-on-first-error with clear failure count message.

---

### 4. Stale BudgetPayload on next query after write

**Pitfall:** `AgentSidebar.handleSend` re-enables input when the HTTP response arrives (finally block, line 145). If user submits a follow-up query while `pendingActions` are still being applied, the next request carries stale pre-mutation data.

**Prevention:** Add `isApplying` state flag separate from `isFetching`. Disable input during both phases. After all `pendingActions` resolve, re-fetch budget data before re-enabling input.

---

### 5. Duplicate write tools with different parameter names create hallucination risk

**Pitfall:** `classify_transaction` (param: `suggestedCategoryId`) and `categorize_transactions_auto` (param: `categoryId`) are functionally identical duplicates. Only `classify_transaction` is in the system prompt (`prompts.ts:26`). Both registered in `agent.ts`. LLM may call the undocumented tool with wrong param name → `categoryId: undefined` silently written.

**Prevention:** Delete `categorize_transactions_auto` from `tools/index.ts` and unregister from `agent.ts`. Keep only `classify_transaction`.

---

### 6. Agent categorizes without user confirmation

**Pitfall:** No confirmation gate exists. `MAX_ITERATIONS = 5` is a LangChain loop cap, not a semantic safety boundary. Agent can silently mutate up to 4 transactions per query.

**Prevention:**

1. System prompt: "Before applying any mutation, list each proposed change and wait for explicit user confirmation before proceeding."
2. Frontend modal: if `pendingActions.length > 0`, show confirmation modal with human-readable summary (date, payee name, current → proposed category). Apply only after user confirms.

---

## Important Pitfalls (address if time permits)

### 7. Rule creation without duplicate detection

**Pitfall:** `rule-add` handler does not check for existing rules with matching conditions (intentional by design per codebase comment). Duplicate rules in same stage → unpredictable behavior.

**Prevention:** Before `rule-add` pendingAction, call `rules-get` and check for existing rule matching payee + category. Use `rule-update` if match exists.

---

### 8. rule-add returns `{ error }` as resolved value, not rejected promise

**Pitfall:** `addRule` returns `{ error: { conditionErrors, actionErrors } }` on validation failure — not a thrown exception. Frontend that doesn't check `result.error` treats failure as success.

**Prevention:** Any `pendingAction` handler calling `rule-add` must check return value for `result.error` and surface failures to the user.

---

### 9. Success message rendered before mutations complete

**Pitfall:** `setMessages(...)` in `AgentSidebar.tsx` (lines 137-139) is called immediately after parsing server response, before `pendingActions` are processed. If mutations fail, user already saw a success claim.

**Prevention:** Show a neutral "Applying changes..." placeholder during write-back phase. Replace with outcome message (success count, failures) after completion.

---

### 10. "Categoria desconhecida" label tricks LLM into recategorizing

**Pitfall:** `AgentSidebar.tsx` line 88 sets `category_name: 'Categoria desconhecida'` for transactions with orphaned category IDs (`t.category` is truthy but not in categoryMap). LLM may treat these as uncategorized.

**Prevention:** System prompt instruction: "Only categorize transactions where `is_uncategorized` is `true`. Never overwrite an existing category unless the user explicitly asks."

---

## Deferred / Acceptable Risks

- **Full transactional rollback:** `transactions-batch-update` is the practical alternative; full undo-group batching is out of scope for v1.4
- **Idempotency keys on pendingActions:** Low probability in local-first single-user architecture
- **Multi-turn stateful confirmation:** Frontend modal achieves safety without server session state

## Roadmap Implications

**Forced dependency order:**

1. Delete `categorize_transactions_auto` (Pitfall 5) — zero-risk refactor, do first
2. Implement `pendingActions` return type (enables all write-back)
3. Add frontend validation (Pitfall 2) + confirmation modal (Pitfall 6) BEFORE first pendingAction is processed
4. Use `transactions-batch-update` as mutation primitive (Pitfall 3)
5. Add `isApplying` state + final re-read (Pitfall 4)
6. Remove dead `context.send()` from tools (Pitfall 1 cleanup)
7. System prompt confirmation instruction (Pitfall 6, second part)

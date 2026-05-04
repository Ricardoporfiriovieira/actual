# Project State: Actual Budget Enhancements

## Project Reference

See: .planning/PROJECT.md (updated 2026-05-03)

**Core value:** Continuous improvement of Actual Budget through targeted features and integrations.
**Current focus:** v1.6 Automatic Transfer Detection — Phase 19 complete (TransferDetector built + 56 tests); Phase 20 next (endpoint integration).

## Current Position

Phase: Phase 20 — Transfer Detection Integration
Plan: —
Status: Ready to plan (Phase 19 complete)
Last activity: 2026-05-04 — Phase 19 complete: TransferDetector with deterministic pairing (TD-01), card payment detection (TD-02), credit reversal detection (TD-03), lossless output (TD-04), 56 unit tests

[██████░░░░░░░░░░░░░░] 33% (Milestone v1.6 — 1/3 phases complete)

## Performance Metrics

**Velocity:**

- Total plans completed: 2 (v1.4)
- Average duration: —
- Total execution time: —

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
| ----- | ----- | ----- | -------- |
| -     | -     | -     | -        |

_Updated after each plan completion_

## Accumulated Context

### Key Decisions

- **Backend Orchestration:** AI logic runs on `sync-server` to protect API keys.
- **LangChain:** Chosen for tool calling and multi-step reasoning.
- **JSON-only Output:** Agent output is restricted to structured JSON for safety.
- **Budget data delivery:** Frontend fetches budget data via `send()` and ships it in the `/ai/query` body — server never opens the budget file (E2EE preserved).
- **In-memory budget store:** Worker holds a `BudgetPayload` snapshot in memory; tools read from it directly without calling loot-core APIs from the server.
- **pendingActions pattern:** Server accumulates write-back actions in `ActionCollector`; returns them in HTTP response body; frontend executes via loot-core `send()`. Server never mutates budget SQLite (E2EE constraint).
- **Safety gates before execution:** SAFE-01 (UUID validation) and SAFE-02 (confirmation modal) must be implemented before INFRA-05 (frontend execution) — Phase 14 groups all four together.
- **Batch mutations:** Use `transactions-batch-update` for categorization to avoid partial failure; `rule-add` for single rule creation (check return value for `result.error`).
- **v1.5 classification architecture:** Frontend collects eligible transactions + budget data, POSTs to `/ai/classify-transactions`; server never opens budget SQLite (E2EE constraint preserved). Rate limiting reuses existing sync-server per-provider limiter.
- **v1.5 filtering is backend-side:** Eligibility filter (FILT-01, FILT-02) runs on the server against the payload sent by the frontend — simpler than client-side filtering and keeps business logic centralized.

### v1.6 Transfer Mechanism (Research Complete)

**Transfer Representation:**

- Transactions linked bidirectionally via `transfer_id` field (both transactions point to each other's ID)
- `transfer_acct` field in payee: payees with `transfer_acct` set to an account ID are "transfer payees" — automatically created for each account
- Example: Account "checking" gets a payee `{ name: '', transfer_acct: 'checking' }`

**Creating Transfer Pairs:**

- Use `send('transactions-batch-update', { updated: [...], runTransfers: true })` (runTransfers=true is default)
- Set transaction `payee` to the transfer payee of the destination account (payee with `transfer_acct = destinationAccountId`)
- `transactions-batch-update` handler automatically detects transfer payees and creates the paired transaction with amount negated
- Can also explicitly set both transactions with `transfer_id` bidirectionally, but payee detection is simpler
- Example workflow: when user confirms transfer pair, frontend sets `payee` on source transaction to destination's transfer payee, calls `transactions-batch-update`, paired transaction is auto-created in destination account with negated amount

**Detecting Transfers:**

- Check `transaction.transfer_id` field — if not null/undefined, it's already paired
- Current filtering (Phase 16): excludes transactions where `transfer_id` is non-null

**v1.6 Implementation Strategy:**

- Phase 19 `TransferDetector` detects _new_ unpaired transfers by: matching amount (same absolute value), date (±3 days), opposite directions (one out, one in), different accounts
- Phase 20 integrates detector into `/ai/classify-transactions`, returns detected transfers with `type: 'transfer'` and optional `suggestedPairId`
- Phase 21 frontend review shows pairs + unpaired candidates; on confirmation, frontend calls `send('transactions-batch-update')` with transfer payee set, triggering auto-pairing

### Pending Todos

- [x] Capture Phase 12 context (2026-04-26)
- [x] Plan Phase 12: Cleanup & Types Foundation (TOOL-02, INFRA-01, INFRA-02)
- [x] Define v1.5 roadmap (Phases 16-18)
- [x] Research loot-core transfer mechanism before scoping v1.6 (2026-05-03)
- [ ] Research loot-core rule engine API (`rules-add`, `RuleEntity`) before implementing Phase 15 create_categorization_rule tool
- [ ] Research correct transaction update command (`transaction-update` vs `transactions-batch-update`) — confirmed: use `transactions-batch-update` for batch
- [ ] Deferred from v1.3: PT-BR locale, Markdown rendering, R$ formatter (low priority)
- [x] Inspect actual-ai Handlebars prompt template before implementing Phase 16 prompt generator (BE-02)
- [ ] Plan Phase 19: Backend Transfer Detection (TD-01—TD-04)

### Blockers/Concerns

None.

### Quick Tasks Completed

| #          | Description                                                          | Date       | Commit    | Directory                                                                                           |
| ---------- | -------------------------------------------------------------------- | ---------- | --------- | --------------------------------------------------------------------------------------------------- |
| 260428-ep3 | Fix AI worker timeout error in /ai/query endpoint (30000ms exceeded) | 2026-04-28 | 1231a7f22 | [260428-ep3-fix-ai-worker-timeout](./quick/260428-ep3-fix-ai-worker-timeout/)                       |
| 260428-ep4 | Fix AI agent reporting wrong uncategorized count (context overflow)  | 2026-04-28 | cf462864e | [260428-ep4-fix-uncategorized-count-overflow](./quick/260428-ep4-fix-uncategorized-count-overflow/) |

## Session Continuity

Last session: 2026-05-02
Stopped at: Phase 17 planning complete — 2 plans ready to execute (Wave 1: 17-01 button+modalsSlice, Wave 2: 17-02 ClassifyTransactionsModal+registry).
Resume file: `.planning/phases/17-frontend-batch-classification-ui/17-01-PLAN.md`
Next action: `/gsd-execute-phase 17`

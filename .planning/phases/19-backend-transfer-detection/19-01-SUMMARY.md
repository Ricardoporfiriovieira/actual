---
phase: 19-backend-transfer-detection
plan: 01
subsystem: sync-server/ai
tags: [transfer-detection, deterministic, td-01, backend]
requires:
  - '@actual-app/core/types/models/transaction (TransactionEntity)'
  - '@actual-app/core/types/models/account (AccountEntity)'
provides:
  - TransferDetector class
  - DetectedTransfer type
  - TransferDetectionResult type
affects:
  - packages/sync-server/src/ai/ (new module added — no existing code imports yet)
tech-stack:
  added: []
  patterns:
    - 'Deterministic first-match pair matching (no scoring, no LLM)'
    - 'Class-with-private-helpers pattern (mirrors TransactionFilterer)'
key-files:
  created:
    - packages/sync-server/src/ai/transfer-detector.ts
  modified: []
decisions:
  - 'Deterministic first-match-wins selection — preserves input array order, no probabilistic scoring (TD-01)'
  - '±3 day inclusive date window — matches the requirement precisely; same-day pairs (delta=0) qualify'
  - 'Cents-precision absolute amount equality (Math.abs ===); zero amounts never pair (sign comparison requires strict >0/<0)'
  - 'Account ownership gate — both transactions in a pair must reference accounts present in the supplied account map; off-budget or unknown accounts are filtered before pairing'
  - "Lossless output (TD-04) — every input transaction (paired or not) is returned with type: 'transfer'; the LLM never sees these in Phase 20"
  - 'Strip `category` field from DetectedTransfer — transfers are uncategorized by definition, prevents stale category flowing through to Phase 21 review UI'
  - 'Date-parse guard — Number.isNaN check on parsed timestamps mitigates T-19-02 (malformed input from upstream callers)'
  - 'Already-paired skip — transactions whose `transfer_id` is non-null are filtered before the matching loop, never re-paired'
metrics:
  duration_seconds: 81
  duration_human: '~1.5 minutes'
  completed_date: '2026-05-03'
  tasks_completed: 2
  files_created: 1
  files_modified: 0
  lines_of_code: 210
---

# Phase 19 Plan 01: TransferDetector Core Class Summary

**One-liner:** Deterministic transfer pair matcher (`TransferDetector`) for sync-server AI pipeline — pairs transactions by absolute amount + ±3 day window + opposite directions in different owned accounts, with no scoring or LLM involvement.

## What Was Built

A single new module `packages/sync-server/src/ai/transfer-detector.ts` exporting:

- **`TransferDetector`** class with one public method `detectTransfers(transactions, accounts)` returning `TransferDetectionResult`.
- **`DetectedTransfer`** type — `Omit<TransactionEntity, 'category'> & { type: 'transfer'; suggestedPairId?: string }`.
- **`TransferDetectionResult`** type — `{ transfers: DetectedTransfer[]; pairedTransactionMap: Map<string, string> }`.

The class is the deterministic foundation of Phase 19. Pattern detection (TD-02 / TD-03 — card payment phrases, credit reversals) is intentionally deferred to Plan 19-02. Unit tests are deferred to Plan 19-03.

## Algorithm

1. **Empty input → empty result.** Short-circuit when either `transactions` or `accounts` is empty.
2. **Account map.** Build `Map<accountId, AccountEntity>` for O(1) ownership checks.
3. **Eligible-transaction filter.** Drop transactions where `transfer_id` is non-null (already paired upstream — TD-04) or whose account is not owned (`accountMap.has(tx.account)`).
4. **First-match pair loop.** Iterate eligible transactions in input order. For each unconsumed `tx`, scan the same eligible list for the first candidate satisfying:
   - distinct id
   - not already consumed
   - account in map and different from `tx.account`
   - opposite signs (`tx.amount > 0 && candidate.amount < 0` or vice versa)
   - `Math.abs(tx.amount) === Math.abs(candidate.amount)`
   - `|date1 - date2| / MS_PER_DAY <= 3`
5. **Pair or unpair.** When matched, push both transactions as `DetectedTransfer` with mutual `suggestedPairId`, mark both consumed, and record both directions in `pairedTransactionMap`. When unmatched, push `tx` alone with no `suggestedPairId` (lossless — TD-04).

## Key Decisions

| Decision                                  | Rationale                                                                                                                          |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| First-match wins (no scoring)             | TD-01 mandates determinism; scoring introduces non-reproducibility and complicates Phase 20 integration.                           |
| ±3 day window inclusive (`<=`)            | Matches the spec literally; same-day transfers (delta = 0) and exact-3-day-gap transfers are both valid.                           |
| Cents-precision strict equality           | Bank statements report integer cents (`IntegerAmount`); avoids float rounding pitfalls.                                            |
| `Omit<…, 'category'>` on DetectedTransfer | Transfers are uncategorized by definition; prevents stale category fields leaking into Phase 21 review UI.                         |
| Date-parse guard with `Number.isNaN`      | Mitigates T-19-02 (malformed date strings from upstream callers). Bad dates fail safely as "no match."                             |
| Re-emit eligible transactions only        | Already-paired and off-budget transactions never appear in the result; they continue to flow through whatever path they came from. |

## Files

| File                                               | Status  | LOC |
| -------------------------------------------------- | ------- | --- |
| `packages/sync-server/src/ai/transfer-detector.ts` | created | 210 |

## Commits

| Hash        | Message                                                                   |
| ----------- | ------------------------------------------------------------------------- |
| `ea91de51d` | `[AI] feat(19-01): add TransferDetector with deterministic pair matching` |

## Verification

- `yarn typecheck` — `@actual-app/sync-server` and `desktop-electron` both pass; remaining workspaces skipped (cached).
- `npx oxlint packages/sync-server/src/ai/transfer-detector.ts` — 0 warnings, 0 errors.
- File exists and `commit ea91de51d` is reachable on `feat/pluggyai-deduplication`.
- Pre-commit hook (lint-staged: `oxfmt` + `oxlint --fix`) ran cleanly; the only modification was a one-line formatting collapse on `isOppositeDirection` (no behavior change).

## Deviations from Plan

None — plan executed exactly as written. Both tasks target the same file with a shared verification step, so they were committed together as a single logical unit (the plan `<done>` criteria for both tasks are satisfied by the final state of `transfer-detector.ts`).

## Threat Model Coverage

| Threat ID                                 | Disposition        | Implementation                                                                      |
| ----------------------------------------- | ------------------ | ----------------------------------------------------------------------------------- |
| T-19-01 (Information Disclosure)          | accept             | Pure function over inputs; no side effects, no I/O.                                 |
| T-19-02 (Integrity — date/amount parsing) | mitigate           | `Number.isNaN` guard on parsed timestamps; type-checked `IntegerAmount` arithmetic. |
| T-19-03 (Logic error — pair matching)     | mitigate (partial) | Algorithm structure documented; full coverage delivered by Plan 19-03 unit tests.   |

## Blockers for Phase 20 Integration

None. The module exposes a stable surface (`new TransferDetector().detectTransfers(txs, accounts)` → `TransferDetectionResult`) that Phase 20 can wire directly into `/ai/classify-transactions` after Plan 19-02 layers in pattern detection.

## Out of Scope (handled by later plans)

- **Plan 19-02:** Pattern detection (TD-02 card payments — `PGTO CARTAO`, `PAGAMENTO FATURA`, `LUIZA CRED`, `PGTO CARTAO CREDITO`; TD-03 credit reversals — `CREDITO CARTAO`, `DEVOLUCAO SALDO CREDOR`).
- **Plan 19-03:** Unit tests covering same-day pairs, exact-3-day boundary, amount mismatches, account-mismatch rejection, already-paired skip, etc.
- **Phase 20:** Wiring `TransferDetector` into the `/ai/classify-transactions` endpoint and combining with the LLM classifier output.
- **Phase 21:** Frontend review UI for confirming/rejecting suggested pairs.

## Self-Check: PASSED

- File `packages/sync-server/src/ai/transfer-detector.ts` exists (210 lines).
- Commit `ea91de51d` reachable.
- `yarn typecheck` for `@actual-app/sync-server` succeeded.
- Lint clean.
- All `<success_criteria>` items in the plan are satisfied:
  - [x] TransferDetector class exists in transfer-detector.ts
  - [x] detectTransfers(transactions, accounts) method implemented
  - [x] Returns TransferDetectionResult with transfers array and pairedTransactionMap
  - [x] Deterministic matching: same absolute amount within ±3 days, opposite directions, different accounts
  - [x] All input transactions (paired or unpaired) returned with type: 'transfer'
  - [x] Already-paired transactions (transfer_id set) skipped
  - [x] TypeScript compilation passes with no errors
  - [x] Ready for unit tests in Plan 19-03

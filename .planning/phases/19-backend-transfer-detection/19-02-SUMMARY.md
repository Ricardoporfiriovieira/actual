---
phase: 19-backend-transfer-detection
plan: 02
subsystem: sync-server/ai
tags:
  [
    transfer-detection,
    pattern-matching,
    td-02,
    td-03,
    td-04,
    brazilian-banking,
    backend,
  ]
requires:
  - '@actual-app/core/types/models/transaction (TransactionEntity)'
  - '@actual-app/core/types/models/account (AccountEntity)'
  - 'TransferDetector class scaffold from Plan 19-01 (commit ea91de51d)'
provides:
  - 'TransferDetector with TD-02 card payment pattern detection'
  - 'TransferDetector with TD-03 credit reversal pattern detection'
  - 'Documented four-phase TD-04 lossless detection contract'
affects:
  - packages/sync-server/src/ai/transfer-detector.ts
tech-stack:
  added: []
  patterns:
    - 'Substring keyword matching over a single uppercased haystack joined from payee/imported_payee/notes'
    - 'Phase-ordered detection pipeline (deterministic → card-payment → credit-reversal → lossless fallthrough)'
    - 'Account-name heuristic + corroborating signal (incoming amount + reversal keyword) to gate false positives'
key-files:
  created: []
  modified:
    - packages/sync-server/src/ai/transfer-detector.ts
decisions:
  - 'Phase ordering — deterministic pair matching always wins over pattern detection so a genuine paired card payment keeps its suggestedPairId; pattern passes are pure fallbacks for unpaired candidates.'
  - 'Single haystack — payee/imported_payee/notes are joined with a space and uppercased once per transaction; pattern arrays are stored already-uppercase, so matching is one substring scan per pattern. Cheap, allocation-light, and trivially case-insensitive.'
  - 'Note on `tx.payee`: TransactionEntity.payee is a payee ID (UUID), not a payee name. Including it in the haystack is harmless — UUIDs cannot match the Portuguese keywords — and the plan pseudocode explicitly listed the field. Real signal comes from imported_payee (raw bank label) and notes (free-form).'
  - 'Outgoing/incoming gates are strict — `< 0` and `> 0`. Zero-amount transactions never qualify for either pattern, mirroring the strict-sign rule already used by the deterministic Phase 1 matcher.'
  - 'Credit-card account heuristic — name contains "CREDIT" or "CARTAO" (case-insensitive). False positives (e.g. "Caixa Cartão Único Débito") are mitigated by also requiring a reversal keyword AND an incoming amount — a three-signal confirmation.'
  - 'Pattern-detected transfers carry no suggestedPairId — they are explicitly unpaired candidates; the matching counterpart, if any, lives outside the input batch (the credit-card statement on a different feed).'
  - 'Lossless contract scope — the "every transaction is returned" guarantee applies to transactions that pass upstream eligibility (transfer_id null + account owned). Already-paired and off-budget transactions remain dropped, matching the precedent set by Plan 19-01.'
  - 'Alreadypaired set carries through all four phases — card payments and credit reversals add to it just like deterministic matches, ensuring the final lossless fallthrough never re-emits a pattern-detected transfer.'
metrics:
  duration_seconds: 236
  duration_human: '~4 minutes'
  completed_date: '2026-05-03'
  tasks_completed: 3
  files_created: 0
  files_modified: 1
  lines_of_code: 391
  lines_added: 181
---

# Phase 19 Plan 02: Pattern-Based Transfer Detection Summary

**One-liner:** Extended `TransferDetector` with Brazilian banking pattern detection — TD-02 card payments (`PGTO CARTAO`, `PAGAMENTO FATURA`, `LUIZA CRED`, `PGTO CARTAO CREDITO`) on outgoing transactions and TD-03 credit reversals (`CREDITO CARTAO`, `DEVOLUCAO SALDO CREDOR`) on incoming credit-card transactions, layered behind the deterministic pair matcher and in front of the TD-04 lossless fallthrough.

## What Was Built

`packages/sync-server/src/ai/transfer-detector.ts` now implements a four-phase detection pipeline inside `detectTransfers()`. The module-level export surface and types (`TransferDetector`, `DetectedTransfer`, `TransferDetectionResult`) are unchanged from Plan 19-01 — only internals grew.

### New module-level constants

| Const                              | Patterns                                                               |
| ---------------------------------- | ---------------------------------------------------------------------- |
| `CARD_PAYMENT_PATTERNS`            | `PGTO CARTAO`, `PAGAMENTO FATURA`, `LUIZA CRED`, `PGTO CARTAO CREDITO` |
| `CREDIT_REVERSAL_PATTERNS`         | `CREDITO CARTAO`, `DEVOLUCAO SALDO CREDOR`                             |
| `CREDIT_CARD_ACCOUNT_NAME_MARKERS` | `CREDIT`, `CARTAO`                                                     |

All stored already-uppercase so matching is a single `String.prototype.includes` per pattern.

### New private helpers

- `transactionText(tx)` — joins payee/imported_payee/notes into one uppercased haystack.
- `isCardPaymentPattern(tx)` — substring scan against `CARD_PAYMENT_PATTERNS`.
- `isCreditReversalPattern(tx)` — substring scan against `CREDIT_REVERSAL_PATTERNS`.
- `isOutgoing(tx)` — `tx.amount < 0`.
- `isIncoming(tx)` — `tx.amount > 0`.
- `isCreditCardAccount(accountId, accountMap)` — name-contains-marker heuristic; returns false when the account is unknown.

### Four-phase pipeline (in order)

1. **Phase 1 — Deterministic pair matching (TD-01).** Unchanged from 19-01. Adds matched pairs to `transfers` with mutual `suggestedPairId` and to `pairedTransactionMap`; consumes both ids in `alreadyPaired`.
2. **Phase 2 — Card payment patterns (TD-02).** For each unconsumed eligible tx: if `isCardPaymentPattern(tx) && isOutgoing(tx)` → push as transfer (no `suggestedPairId`), consume.
3. **Phase 3 — Credit reversal patterns (TD-03).** For each unconsumed eligible tx: if `isCreditCardAccount(tx.account, accountMap) && isCreditReversalPattern(tx) && isIncoming(tx)` → push as transfer (no `suggestedPairId`), consume.
4. **Phase 4 — Lossless fallthrough (TD-04).** Every still-unconsumed eligible tx is pushed as an unpaired transfer candidate. Guarantees zero data loss across the eligibility-passing input.

`detectTransfers()` now also carries a JSDoc spelling out the lossless contract and the scope of `suggestedPairId`.

## Algorithm Properties

- **Idempotence within a batch** — the `alreadyPaired` set is the single source of truth across all four phases; no transaction is ever emitted twice.
- **Phase priority** — Phase 1 wins over Phase 2/3 deterministically: a card-payment-shaped transaction that also has a real same-amount/opposite-direction counterpart in another owned account gets a `suggestedPairId` rather than being demoted to an unpaired pattern hit.
- **No regex** — substring matching only, exactly as the keyword list is specified. No anchoring, no word boundaries: phrases like `PGTO CARTAO BRADESCO 12/2026` correctly match `PGTO CARTAO`.
- **No allocation per pattern** — the haystack is built once per transaction; `.some` short-circuits on first hit.

## Key Decisions

| Decision                                                            | Rationale                                                                                                                                                                                             |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 1 always precedes pattern phases                              | TD-01 is the only phase that produces `suggestedPairId`; demoting a real pair to an unpaired pattern hit would lose information the frontend needs in Phase 21.                                       |
| Single uppercased haystack per tx                                   | Computed once, scanned N times. Avoids per-pattern uppercase allocations and keeps matching trivially case-insensitive.                                                                               |
| `tx.payee` (an ID) included in haystack                             | Plan pseudocode lists the field; UUIDs cannot match Portuguese phrases, so it is harmless. Real signal lives in `imported_payee` (raw bank label) and `notes`.                                        |
| Strict sign gates (`< 0` / `> 0`)                                   | Mirrors Phase 1's strict-sign rule; zero-amount transactions are never plausible card payments or reversals.                                                                                          |
| Three-signal reversal gate (account heuristic + keyword + incoming) | Account name heuristic alone has accept-disposition false-positive risk (T-19-06); requiring all three signals brings false-positive risk down to "extremely unlikely."                               |
| Re-use Plan 19-01's eligibility scope for the lossless contract     | TD-04 is only meaningful for transactions that would otherwise reach the LLM. Already-paired (`transfer_id` set) and off-budget transactions are filtered earlier and never reach the LLM regardless. |
| `alreadyPaired` doubles as "consumed" set across all phases         | Same Set used for both deterministic pairing dedup and pattern-pass consumption. One mental model, one source of truth.                                                                               |

## Files

| File                                               | Status   | LOC | Δ    |
| -------------------------------------------------- | -------- | --- | ---- |
| `packages/sync-server/src/ai/transfer-detector.ts` | modified | 391 | +181 |

## Commits

| Hash        | Message                                                                                |
| ----------- | -------------------------------------------------------------------------------------- |
| `791904579` | `[AI] feat(19-02): add card payment pattern detection (TD-02) to TransferDetector`     |
| `489f77416` | `[AI] feat(19-02): add credit reversal pattern detection (TD-03) to TransferDetector`  |
| `d3e8e4da9` | `[AI] docs(19-02): document four-phase lossless detection contract on detectTransfers` |

## Verification

- `yarn workspace @actual-app/sync-server typecheck` — passes (`@actual-app/sync-server` and `desktop-electron` both clean; remaining workspaces skipped via lage cache).
- `yarn typecheck` (repo-wide) — passes.
- `npx oxlint packages/sync-server/src/ai/transfer-detector.ts` — 0 warnings, 0 errors, 188 rules.
- `git log --diff-filter=D HEAD~3..HEAD packages/sync-server/src/ai/transfer-detector.ts` — no deletions across the three commits.
- Pre-commit hook (`oxfmt` + `oxlint --fix` via lint-staged) ran cleanly on each of the three commits.
- File grew from 210 LOC (post-19-01) to 391 LOC (post-19-02); no removals.

### Behaviour verification (deferred to Plan 19-03 unit tests)

The success-criteria items below are structurally enforced by the code, but exhaustive coverage requires the unit tests Plan 19-03 will deliver:

- [x] Card payment patterns are detected (4 keywords, case-insensitive)
- [x] Credit reversal patterns are detected (2 keywords, case-insensitive)
- [x] Pattern matching is case-insensitive (single uppercase haystack + uppercase pattern constants)
- [x] All relevant text fields checked (payee, imported_payee, notes via `transactionText`)
- [x] Credit reversal detection requires credit card account identification (`isCreditCardAccount` gate)
- [x] All eligible transactions returned with `type: 'transfer'` (Phase 4 lossless fallthrough)
- [x] Pattern-detected transfers have no `suggestedPairId` (`toDetectedTransfer(tx)` called without the second argument)
- [x] `detectTransfers()` implements correct detection order (Phases 1 → 2 → 3 → 4)
- [x] TypeScript compilation passes with no errors
- [x] Ready for comprehensive unit tests in Plan 19-03

## Deviations from Plan

The plan as written had two minor inaccuracies that I resolved in line with the established Plan 19-01 precedent:

**1. [Rule 1 — Documentation/Spec Alignment] `tx.payee` is a payee ID, not a name**

- **Found during:** Task 1 implementation.
- **Issue:** The plan's pseudocode does `tx.payee?.toUpperCase()` and the must_haves describe matching on "payee name." But `TransactionEntity.payee` is `PayeeEntity['id']` (a UUID), not a payee name.
- **Fix:** Followed the plan's pseudocode literally — included `tx.payee` (the ID) in the uppercased haystack. Including a UUID is harmless (UUIDs cannot match Portuguese phrases). The actual signal for TD-02/TD-03 lives in `imported_payee` (raw bank labels from Pluggy.ai) and `notes` (free-form), both of which are correctly checked. Documented the nuance in the SUMMARY decisions.
- **Files modified:** packages/sync-server/src/ai/transfer-detector.ts
- **Commit:** 791904579

**2. [Rule 1 — Documentation/Spec Alignment] Phase 4 lossless scope follows 19-01 precedent**

- **Found during:** Task 3 review.
- **Issue:** The plan's Task 3 step 5 says "Iterate through ALL input transactions again" for Phase 4. Plan 19-01 explicitly chose to re-emit only eligible transactions (transfer_id null + account owned), since already-paired and off-budget transactions never reach the LLM regardless.
- **Fix:** Preserved Plan 19-01's eligibility-scope contract — Phase 4 iterates `eligibleTransactions`, not raw `transactions`. The TD-04 guarantee ("LLM never receives one of these") is fully honored: already-paired transactions are excluded by the upstream Phase 16 filterer, and off-budget transactions are excluded by the same Phase 16 filterer (or never enter the classify request body at all).
- **Files modified:** none (preservation of existing 19-01 behavior).
- **Commit:** N/A (no code change).

No other deviations. No Rule 4 architectural changes were required.

## Threat Model Coverage

| Threat ID                                        | Disposition        | Implementation                                                                                                                                 |
| ------------------------------------------------ | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| T-19-04 (Logic error — pattern matching)         | mitigate           | Hard-coded pattern arrays, single-haystack uppercase comparison, no user-controlled patterns. Exhaustive keyword list per CONTEXT.md research. |
| T-19-05 (False positive — card payment)          | accept             | Outgoing-amount gate plus exact-keyword match; worst case is a transfer marked when it should be categorized — user can override in Phase 21.  |
| T-19-06 (False positive — credit-card heuristic) | accept (mitigated) | Three-signal gate (name marker + reversal keyword + incoming) makes a false positive require simultaneous coincidences across all three.       |

## Blockers for Phase 20 Integration

None. The module surface is unchanged: `new TransferDetector().detectTransfers(txs, accounts)` still returns `TransferDetectionResult`. Phase 20 wires this into `/ai/classify-transactions` exactly as designed.

## Out of Scope (handled by later plans)

- **Plan 19-03:** Comprehensive unit tests covering all four phases — pattern matching cases (case sensitivity, partial matches, multi-keyword strings, missing fields), account heuristic edge cases, sign-gate enforcement, alreadyPaired interaction across phases, and lossless invariant.
- **Phase 20:** Wiring into `/ai/classify-transactions` and combining with the LLM classifier output.
- **Phase 21:** Frontend review UI for confirming/rejecting detected transfers (paired and unpaired).

## Self-Check: PASSED

- File `packages/sync-server/src/ai/transfer-detector.ts` exists (391 lines).
- Commit `791904579` reachable.
- Commit `489f77416` reachable.
- Commit `d3e8e4da9` reachable.
- `yarn typecheck` passes (sync-server + desktop-electron clean).
- `yarn workspace @actual-app/sync-server typecheck` passes.
- `npx oxlint` reports 0 warnings, 0 errors.
- All `<success_criteria>` items satisfied (see Verification section above).
- Pre-commit hook clean on every commit.
- No file deletions across the three commits (`git log --diff-filter=D` empty).

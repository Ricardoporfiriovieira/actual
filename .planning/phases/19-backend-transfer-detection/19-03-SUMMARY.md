---
phase: 19-backend-transfer-detection
plan: '03'
subsystem: ai/transfer-detection
tags:
  [testing, unit-tests, transfer-detector, vitest, TD-01, TD-02, TD-03, TD-04]
dependency_graph:
  requires: [19-01, 19-02]
  provides: [transfer-detector-test-contract]
  affects: [phase-20-integration]
tech_stack:
  added: []
  patterns: [vitest-describe-blocks, base-fixtures, spread-override]
key_files:
  created:
    - packages/sync-server/src/ai/transfer-detector.test.ts
  modified: []
decisions:
  - Already-paired transactions (transfer_id set) are excluded from eligibleTransactions and produce length 0 output — lossless contract covers only eligible txs
  - Phase 2 card payment detection has no account type check — fires on any account with keyword + outgoing
  - Tests use explicit fixture overrides (imported_payee: undefined) to isolate specific text fields
  - TD-04 strip-category test uses 'category' in output === false assertion against DetectedTransfer type
metrics:
  duration: '~3 minutes'
  completed: '2026-05-04T11:00:00Z'
  tasks: 1
  files: 1
---

# Phase 19 Plan 03: TransferDetector Comprehensive Test Suite Summary

**One-liner:** 56-case Vitest test suite locking in the four-phase TransferDetector contract (TD-01 deterministic pairing, TD-02 card payments, TD-03 credit reversals, TD-04 lossless output).

## What Was Built

Created `packages/sync-server/src/ai/transfer-detector.test.ts` — a comprehensive unit test suite for the `TransferDetector` class with 56 tests across 5 describe blocks, 1294 lines. All tests pass.

### Test Distribution

| Block       | Requirement                       | Test Count | Coverage                                                                                                                                                                                                 |
| ----------- | --------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TD-01       | Deterministic pair matching       | 13 tests   | Empty inputs, same-day, 1-day, ±3-day boundary, 4-day exclusion, amount mismatch, same direction, same account, already-paired exclusion, unknown-account exclusion, bidirectional map, first-match-wins |
| TD-02       | Card payment pattern detection    | 17 tests   | All 4 keywords (PGTO CARTAO, PAGAMENTO FATURA, LUIZA CRED, PGTO CARTAO CREDITO), case-insensitive, outgoing-only, any account type, both text fields, partial match, Phase 1 priority                    |
| TD-03       | Credit reversal pattern detection | 13 tests   | Both keywords (CREDITO CARTAO, DEVOLUCAO SALDO CREDOR), CREDIT/CARTAO account markers, incoming-only, non-card exclusion, both text fields, Visa Platinum exclusion, all-three-signals required          |
| TD-04       | Lossless output guarantee         | 8 tests    | All eligible returned, unmatched fallthrough, field preservation, category strip, null/undefined fields, already-paired exclusion, unknown-account exclusion, empty input                                |
| Integration | Multi-phase interactions          | 5 tests    | Batch with all 3 patterns, Phase 1 priority over Phase 2, deterministic pair with card account, 2-pair no cross-contamination, mixed already-paired + unknown + eligible                                 |

**Total: 56 tests**

## Key Test Decisions

**1. Already-paired exclusion behavior:** Tests use `toHaveLength(0)` for transactions with `transfer_id` set. The lossless contract (TD-04) applies only to eligible transactions — those without `transfer_id` that belong to a known account. This matches the implementation's `eligibleTransactions` filter.

**2. Phase 2 has no account type check:** Tests explicitly verify that PGTO CARTAO on a regular checking account fires Phase 2 detection (the plan's original code suggested an account type restriction that doesn't exist in the implementation).

**3. Text field isolation:** When testing notes-only patterns, tests set `imported_payee: undefined` to clear the base fixture's 'Some Payee' value, ensuring pattern matches come from the expected field.

**4. Category strip assertion:** Uses `'category' in output === false` to verify that `toDetectedTransfer` properly omits the category field via destructuring, validating the `Omit<TransactionEntity, 'category'>` type.

**5. Integration ordering:** Phase 1 priority test demonstrates that a transaction with both a deterministic pair AND a card payment keyword gets `suggestedPairId` (Phase 1 wins), not just the pattern match.

## Verification

```
yarn workspace @actual-app/sync-server run test src/ai/transfer-detector.test.ts --reporter=verbose

Tests  56 passed (56)
```

Typecheck also passes with `yarn typecheck`.

## Deviations from Plan

None — plan executed as written. The test structure matches the task description precisely. The only adjustment was not using the plan's code examples verbatim where they contradicted the CRITICAL BEHAVIORAL NOTES (already-paired `toHaveLength(0)` vs the plan's `toHaveLength(2)` example) — the behavioral specification was authoritative.

## Threat Flags

None. Test file introduces no new network endpoints, auth paths, or schema changes.

## Self-Check: PASSED

- [x] `packages/sync-server/src/ai/transfer-detector.test.ts` exists (1294 lines)
- [x] Commit `9299e2ede` exists: `[AI] test(19-03): add comprehensive TransferDetector unit tests (TD-01–TD-04)`
- [x] 56 tests pass (0 failures, 0 skipped)
- [x] `yarn typecheck` passes
- [x] 13 TD-01 tests (requirement: 13+)
- [x] 17 TD-02 tests (requirement: 16+)
- [x] 13 TD-03 tests (requirement: 13+)
- [x] 8 TD-04 tests (requirement: 8+)
- [x] 5 integration tests (requirement: 5+)

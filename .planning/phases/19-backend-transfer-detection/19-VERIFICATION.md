---
phase: 19-backend-transfer-detection
verified: 2026-05-04T11:26:22Z
status: human_needed
score: 4/4 must-haves verified
overrides_applied: 0
human_verification:
  - test: 'Run the full test suite and confirm 56 tests pass with no regressions after any future change'
    expected: 'All 56 tests pass, zero failures, zero skips'
    why_human: 'Tests pass now (automated check confirmed 56/56 at time of verification), but the test suite should be re-run after any merge to main or rebase — the CI gate is the reliable confirmation that no regression occurred'
---

# Phase 19: Backend Transfer Detection Verification Report

**Phase Goal:** The backend can identify transfer pairs using deterministic matching and recognize common transfer patterns, categorizing them separately from transactions needing LLM classification
**Verified:** 2026-05-04T11:26:22Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth                                                                                                                                                                                                                                                     | Status     | Evidence                                                                                                                                                                                                                                          |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A `TransferDetector` class exists and implements transfer pair matching: accepts transactions and accounts, returns detected pairs with same absolute amount, dates within ±3 days, opposite directions, different accounts                               | ✓ VERIFIED | `packages/sync-server/src/ai/transfer-detector.ts` line 90 exports `TransferDetector`; `detectTransfers()` method at line 111; 11 deterministic-matching tests all pass (TD-01 describe block)                                                    |
| 2   | Card payment patterns are detected: payee/notes containing (case-insensitive) "PGTO CARTAO", "PAGAMENTO FATURA", "LUIZA CRED", "PGTO CARTAO CREDITO" are flagged as transfer-type candidates                                                              | ✓ VERIFIED | `CARD_PAYMENT_PATTERNS` const at lines 41–46; `isCardPaymentPattern()` method at line 296; Phase 2 wired at lines 173–181; 17 TD-02 tests pass                                                                                                    |
| 3   | Credit reversal patterns are detected: notes containing "CREDITO CARTAO" or "DEVOLUCAO SALDO CREDOR" on credit card accounts are flagged as credit transfer candidates                                                                                    | ✓ VERIFIED | `CREDIT_REVERSAL_PATTERNS` const at lines 55–58; `isCreditCardAccount()` heuristic at line 346; Phase 3 wired at lines 183–200; 13 TD-03 tests pass                                                                                               |
| 4   | All detected transfers (paired or unpaired) are returned with `type: 'transfer'` in the results; the LLM never receives these transactions as input (Phase 19 portion: the class returns all with `type: 'transfer'`; LLM exclusion is wired in Phase 20) | ✓ VERIFIED | `toDetectedTransfer()` at line 377 sets `type: 'transfer'` on every emission; Phase 4 lossless fallthrough at lines 202–210 ensures zero drop; 8 TD-04 tests pass; LLM exclusion endpoint wiring is deferred to Phase 20 SC3 (see Deferred Items) |

**Score:** 4/4 truths verified

### Deferred Items

Items not yet met but explicitly addressed in later milestone phases.

| #   | Item                                                                                                           | Addressed In | Evidence                                                                                                                                                                           |
| --- | -------------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | LLM exclusion wiring — "the LLM never receives these transactions as input" (endpoint integration half of SC4) | Phase 20     | Phase 20 SC3: "Transactions with `type: 'transfer'` never reach the LLM; they are classified based on pattern matching alone"; Phase 20 goal: "exclude transfers from LLM payload" |

### Required Artifacts

| Artifact                                                | Expected                                             | Status     | Details                                                                                                |
| ------------------------------------------------------- | ---------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------ |
| `packages/sync-server/src/ai/transfer-detector.ts`      | TransferDetector class with detectTransfers() method | ✓ VERIFIED | 391 lines; exports `TransferDetector`, `DetectedTransfer`, `TransferDetectionResult`; TypeScript clean |
| `packages/sync-server/src/ai/transfer-detector.test.ts` | Comprehensive unit tests (min 300 lines, 40+ cases)  | ✓ VERIFIED | 1294 lines; 56 test cases across 5 describe blocks                                                     |

### Key Link Verification

| From                        | To                                                                     | Via                                                         | Status  | Details                                                                                       |
| --------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------- |
| `transfer-detector.test.ts` | `transfer-detector.ts`                                                 | `import { TransferDetector } from './transfer-detector.js'` | ✓ WIRED | Line 5 of test file; `new TransferDetector()` in `beforeEach`                                 |
| `detectTransfers()` Phase 2 | `isCardPaymentPattern()` + `isOutgoing()`                              | direct method call                                          | ✓ WIRED | Lines 177–181; both helpers called; 17 passing tests confirm behavior                         |
| `detectTransfers()` Phase 3 | `isCreditCardAccount()` + `isCreditReversalPattern()` + `isIncoming()` | direct method calls                                         | ✓ WIRED | Lines 193–199; all three signals required; 13 passing tests confirm behavior                  |
| `detectTransfers()` Phase 4 | `toDetectedTransfer()` (lossless fallthrough)                          | direct method call                                          | ✓ WIRED | Lines 205–210; every unconsumed eligible tx emitted; 8 lossless tests confirm                 |
| `transactionText()` helper  | `payee`, `imported_payee`, `notes` fields                              | join + toUpperCase()                                        | ✓ WIRED | Lines 366–370; three fields joined; tests confirm case-insensitive matching across all fields |

### Data-Flow Trace (Level 4)

Not applicable — `TransferDetector` is a pure computation class with no external data sources or rendered output. All data flows from input parameters to return value; no DB queries, no state, no rendering.

### Behavioral Spot-Checks

| Behavior                                                 | Command                                                                              | Result                | Status |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------- | ------ |
| 56 test cases all pass                                   | `yarn workspace @actual-app/sync-server run test transfer-detector.test.ts -- --run` | 56 passed, 0 failed   | ✓ PASS |
| TypeScript compilation passes with no errors             | `yarn workspace @actual-app/sync-server typecheck`                                   | "All files passed"    | ✓ PASS |
| CARD_PAYMENT_PATTERNS contains all 4 required keywords   | grep in transfer-detector.ts                                                         | Lines 42–45 confirmed | ✓ PASS |
| CREDIT_REVERSAL_PATTERNS contains both required keywords | grep in transfer-detector.ts                                                         | Lines 56–57 confirmed | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description                                                                                                        | Status                                                       | Evidence                                                                                        |
| ----------- | ----------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| TD-01       | 19-01       | Backend identifies transfer pairs deterministically (same amount, ±3 days, opposite direction, different accounts) | ✓ SATISFIED                                                  | Phase 1 algorithm in detectTransfers(); 11 TD-01 tests pass including boundary cases            |
| TD-02       | 19-02       | Backend identifies card payment transfers (PGTO CARTAO, PAGAMENTO FATURA, LUIZA CRED, PGTO CARTAO CREDITO)         | ✓ SATISFIED                                                  | Phase 2 with CARD_PAYMENT_PATTERNS; 17 TD-02 tests pass covering all 4 keywords                 |
| TD-03       | 19-02       | Backend identifies credit reversals (CREDITO CARTAO, DEVOLUCAO SALDO CREDOR) on credit card accounts               | ✓ SATISFIED                                                  | Phase 3 with CREDIT_REVERSAL_PATTERNS + isCreditCardAccount(); 13 TD-03 tests pass              |
| TD-04       | 19-02       | Transfer detection is lossless — all detected transfers returned with `type: 'transfer'`, LLM never receives them  | ✓ SATISFIED (partial — endpoint wiring deferred to Phase 20) | `toDetectedTransfer()` + Phase 4 fallthrough; 8 TD-04 tests pass; LLM exclusion in Phase 20 SC3 |

### Anti-Patterns Found

| File                   | Line | Pattern    | Severity | Impact |
| ---------------------- | ---- | ---------- | -------- | ------ |
| `transfer-detector.ts` | —    | None found | —        | —      |

No TODOs, FIXMEs, placeholder implementations, empty returns, or hardcoded stubs detected. All methods have substantive implementations.

### Human Verification Required

#### 1. Post-merge test suite regression check

**Test:** After any future rebase, merge, or dependency update, run `yarn workspace @actual-app/sync-server run test transfer-detector.test.ts -- --run`
**Expected:** 56 tests pass with zero failures and zero skips
**Why human:** Automated verification confirmed 56/56 at time of this verification; CI is the reliable gate that no future change regresses the suite

### Gaps Summary

No gaps. All four roadmap success criteria are satisfied within Phase 19's scope. The second clause of SC4 ("the LLM never receives these transactions as input") is the endpoint wiring responsibility explicitly assigned to Phase 20 — it is addressed there and recorded as a deferred item above, not a gap.

---

_Verified: 2026-05-04T11:26:22Z_
_Verifier: Claude (gsd-verifier)_

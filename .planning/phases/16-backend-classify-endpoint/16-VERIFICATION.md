---
phase: 16-backend-classify-endpoint
verified: 2026-05-02T18:07:57Z
status: passed
score: 11/13 must-haves verified
overrides_applied: 2
gaps:
  - truth: 'FILT-01 off-budget account transactions are excluded from the LLM payload'
    status: override
    override: accepted
    override_reason: 'Design decision — SC-1 in 16-CONTEXT.md: ClassifyPayload has no accounts field (E2EE constraint; server cannot open budget SQLite). Off-budget filtering is delegated to the Phase 17 frontend, which pre-filters before sending the payload. REQUIREMENTS.md FILT-01 text predates this decision and needs a doc-only update in a future pass.'
    override_by: 'Ricardo Vieira, 2026-05-02'
    artifacts:
      - path: 'packages/sync-server/src/ai/transaction-filterer.ts'
        issue: 'filter(transactions: TransactionEntity[]) has no accounts parameter; off-budget check is structurally absent by design'
  - truth: 'SC-4: When multiple transactions are sent, the endpoint uses the existing sync-server rate limiter'
    status: override
    override: accepted
    override_reason: "Design decision — D-03 in 16-CONTEXT.md: sequential for...of loop is the approved Phase 16 rate-limiting strategy. It achieves the intent of SC-4 (no burst LLM calls) without porting actual-ai's full RateLimiter class. ROADMAP SC-4 literal wording predates this decision; doc update deferred."
    override_by: 'Ricardo Vieira, 2026-05-02'
    artifacts:
      - path: 'packages/sync-server/src/app-ai.ts'
        issue: 'for...of sequential loop; express-rate-limit not wired — intentional per D-03'
human_verification:
  - test: 'POST /ai/classify-transactions end-to-end with real LLM'
    expected: 'With a valid session, ai_opt_in=1, and real Gemini/Claude API key, sending 2-3 uncategorized transactions returns { results: [...], failed: [] } with HTTP 200 and each result has transactionId, type, categoryId/suggestedCategoryName'
    why_human: 'LLM invocation cannot be tested without running the server and a live API key; JSON parsing of LLM response, markdown code-fence stripping, and type dispatching are integration concerns'
---

# Phase 16: Backend Classify Endpoint Verification Report

**Phase Goal:** The sync-server exposes a working `/ai/classify-transactions` endpoint that accepts frontend-provided budget data, filters eligible transactions, generates accurate category suggestions via the LLM, and respects provider rate limits
**Verified:** 2026-05-02T18:07:57Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth                                                                                                                                                                        | Status     | Evidence                                                                                                                                     |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | ClassifyResult, ClassifyPayload, and ClassifyResponse types exist and are exported from loot-core                                                                            | ✓ VERIFIED | `packages/loot-core/src/types/classify.ts` lines 6, 19, 24 — three named exports confirmed                                                   |
| 2   | ClassifyResult is a discriminated union with 'existing' (categoryId, categoryName) and 'new' (suggestedCategoryName) variants                                                | ✓ VERIFIED | Lines 7-17 in classify.ts — exact discriminated union shape confirmed                                                                        |
| 3   | ClassifyPayload has no 'accounts' field                                                                                                                                      | ✓ VERIFIED | classify.ts lines 24-29 — only transactions, categoryGroups, payees, rules                                                                   |
| 4   | TransactionFilterer.filter() excludes transfers, parent transactions, starting-balance transactions, and transactions with no payee or imported_payee                        | ✓ VERIFIED | transaction-filterer.ts lines 11-30 — all four FILT-01 exclusions implemented; 11 unit tests pass                                            |
| 5   | TransactionFilterer.filter() excludes transactions whose notes contain '#actual-ai-miss'                                                                                     | ✓ VERIFIED | transaction-filterer.ts line 37 — `(tx.notes ?? '').includes(ACTUAL_AI_MISS_TAG)`                                                            |
| 6   | TransactionFilterer does NOT filter on account off-budget status                                                                                                             | ✓ VERIFIED | No accounts parameter, no off-budget logic present — but see gap: FILT-01 requires it                                                        |
| 7   | generateClassifyPrompt produces prompt with amount, type, payee (resolved), imported_payee fallback, date, description (conditional), category groups, and JSON instructions | ✓ VERIFIED | classify-prompt.ts lines 76-164 — all fields rendered; 12 unit tests pass (all green)                                                        |
| 8   | generateClassifyPrompt omits web search section                                                                                                                              | ✓ VERIFIED | No web search text anywhere in classify-prompt.ts; test confirms absence                                                                     |
| 9   | POST /ai/classify-transactions is registered and requires auth + ai_opt_in                                                                                                   | ✓ VERIFIED | app-ai.ts lines 131-256 — route registered; lines 135-140: validateSession + 403 for non-opted-in                                            |
| 10  | POST /ai/classify-transactions returns 503 when no API key configured                                                                                                        | ✓ VERIFIED | app-ai.ts lines 156-164 — try/catch on getModelWithFallback, 503 on throw                                                                    |
| 11  | POST /ai/classify-transactions filters through TransactionFilterer before LLM calls                                                                                          | ✓ VERIFIED | app-ai.ts lines 167-168 — `new TransactionFilterer()` + `filterer.filter(transactions ?? [])` before for...of loop                           |
| 12  | FILT-01: off-budget account transactions excluded                                                                                                                            | ✗ FAILED   | TransactionFilterer has no accounts parameter; FILT-01 requirement includes off-budget exclusion but no backend enforcement exists — see gap |
| 13  | SC-4: endpoint uses existing sync-server rate limiter for multi-transaction requests                                                                                         | ✗ FAILED   | Sequential for...of loop is the only pacing mechanism; express-rate-limit is not wired to /ai/classify-transactions — see gap                |

**Score:** 11/13 truths verified

### Required Artifacts

| Artifact                                                   | Expected                                                       | Status     | Details                                                        |
| ---------------------------------------------------------- | -------------------------------------------------------------- | ---------- | -------------------------------------------------------------- |
| `packages/loot-core/src/types/classify.ts`                 | ClassifyResult tagged union, ClassifyPayload, ClassifyResponse | ✓ VERIFIED | Exists, 30 lines, pure type exports only, no runtime code      |
| `packages/sync-server/src/ai/transaction-filterer.ts`      | TransactionFilterer class with filter() method                 | ✓ VERIFIED | Exists, 43 lines, exported class, FILT-01+FILT-02 implemented  |
| `packages/sync-server/src/ai/transaction-filterer.test.ts` | 11 unit tests                                                  | ✓ VERIFIED | Exists, all 11 tests passing                                   |
| `packages/sync-server/src/ai/classify-prompt.ts`           | generateClassifyPrompt function                                | ✓ VERIFIED | Exists, 165 lines, exported function, no Handlebars dependency |
| `packages/sync-server/src/ai/classify-prompt.test.ts`      | 12 unit tests                                                  | ✓ VERIFIED | Exists, all 12 tests passing                                   |
| `packages/sync-server/src/app-ai.ts`                       | POST /ai/classify-transactions route handler                   | ✓ VERIFIED | Route registered at line 131, full handler through line 256    |

### Key Link Verification

| From                      | To                                          | Via                                                                  | Status  | Details                                                 |
| ------------------------- | ------------------------------------------- | -------------------------------------------------------------------- | ------- | ------------------------------------------------------- |
| `app-ai.ts`               | `transaction-filterer.ts`                   | `import { TransactionFilterer } from './ai/transaction-filterer.js'` | ✓ WIRED | Line 14 in app-ai.ts; used at line 167                  |
| `app-ai.ts`               | `classify-prompt.ts`                        | `import { generateClassifyPrompt } from './ai/classify-prompt.js'`   | ✓ WIRED | Line 10 in app-ai.ts; used at line 182                  |
| `app-ai.ts`               | `loot-core/src/types/classify`              | `import type { ClassifyPayload, ClassifyResponse, ClassifyResult }`  | ✓ WIRED | Lines 1-5 in app-ai.ts; all three types used in handler |
| `app-ai.ts`               | `providers.ts`                              | `import { getModelWithFallback } from './ai/providers.js'`           | ✓ WIRED | Line 13 in app-ai.ts; used at line 157                  |
| `app.ts`                  | `app-ai.ts`                                 | `app.use('/ai', aiApp.handlers)`                                     | ✓ WIRED | app.ts line 64 — aiApp imported line 12, mounted at /ai |
| `transaction-filterer.ts` | `@actual-app/core/types/models/transaction` | `import type { TransactionEntity }`                                  | ✓ WIRED | Line 1 in transaction-filterer.ts                       |
| `classify-prompt.ts`      | `@actual-app/core/types/models/transaction` | `import type { TransactionEntity }`                                  | ✓ WIRED | Line 8 in classify-prompt.ts                            |

### Data-Flow Trace (Level 4)

| Artifact                           | Data Variable       | Source                                                  | Produces Real Data                | Status    |
| ---------------------------------- | ------------------- | ------------------------------------------------------- | --------------------------------- | --------- |
| `app-ai.ts /classify-transactions` | `results`, `failed` | `model.invoke(prompt)` per eligible transaction         | LLM produces real data (API call) | ✓ FLOWING |
| `app-ai.ts /classify-transactions` | `eligible`          | `filterer.filter(transactions ?? [])` from request body | Frontend-provided payload data    | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior                              | Command                                                                       | Result                | Status |
| ------------------------------------- | ----------------------------------------------------------------------------- | --------------------- | ------ |
| TransactionFilterer 11 tests          | `yarn workspace @actual-app/sync-server run test` (grep transaction-filterer) | 11 passed             | ✓ PASS |
| generateClassifyPrompt 12 tests       | `yarn workspace @actual-app/sync-server run test` (grep classify-prompt)      | 12 passed             | ✓ PASS |
| Total sync-server test suite          | `yarn workspace @actual-app/sync-server run test`                             | 419 passed (39 files) | ✓ PASS |
| Route registration in app-ai.ts       | `grep classify-transactions packages/sync-server/src/app-ai.ts`               | Found at line 131     | ✓ PASS |
| Sequential for...of (not Promise.all) | `grep "Promise.all" packages/sync-server/src/app-ai.ts`                       | No matches            | ✓ PASS |
| Real API call end-to-end with LLM     | Requires running server + API key                                             | N/A                   | ? SKIP |

### Requirements Coverage

| Requirement | Source Plan | Description                                                                                                            | Status      | Evidence                                                                                                                                           |
| ----------- | ----------- | ---------------------------------------------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| BE-01       | 16-03       | POST /ai/classify-transactions accepts { transactions, categoryGroups, payees, rules } and returns { results, failed } | ✓ SATISFIED | Route registered, ClassifyPayload destructured, ClassifyResponse returned at line 254                                                              |
| BE-02       | 16-02       | Prompt generator based on actual-ai's template, integrated with LLM provider                                           | ✓ SATISFIED | generateClassifyPrompt ported from actual-ai Handlebars template; wired via model.invoke(prompt)                                                   |
| BE-03       | 16-03       | Classification respects LLM rate limits                                                                                | PARTIAL     | Sequential for...of loop provides natural pacing but does not use the existing sync-server rate limiter infrastructure per ROADMAP SC-4            |
| FILT-01     | 16-01       | Filter excludes transfers, parent splits, off-budget, starting-balance, payee-less transactions                        | PARTIAL     | Transfers, parent splits, starting-balance, payee-less all excluded. Off-budget exclusion absent — design decision: frontend pre-filters (see gap) |
| FILT-02     | 16-01       | Transactions tagged #actual-ai-miss are excluded                                                                       | ✓ SATISFIED | transaction-filterer.ts line 37; dedicated test case passes                                                                                        |

### Anti-Patterns Found

| File                   | Line | Pattern | Severity | Impact                                                                    |
| ---------------------- | ---- | ------- | -------- | ------------------------------------------------------------------------- |
| No anti-patterns found | —    | —       | —        | No TODO/FIXME/placeholder/empty returns in any of the four phase-16 files |

### Human Verification Required

#### 1. End-to-End Classification with Live LLM

**Test:** Start the sync-server, log in with a valid session, opt in to AI, configure a Gemini or Claude API key, then POST to `/ai/classify-transactions` with a body like `{ transactions: [{id:"tx1", account:"acc1", date:"2024-01-15", amount:-5000, payee:null, imported_payee:"SUPERMARKET XYZ"}], categoryGroups: [{id:"g1", name:"Food", categories:[{id:"c1", name:"Groceries", group:"g1"}]}], payees: [], rules: [] }`.
**Expected:** HTTP 200 with `{ results: [{transactionId:"tx1", type:"existing"|"new", ...}], failed: [] }`
**Why human:** LLM API call cannot be tested without a running server and real API credentials. JSON parsing of LLM response, markdown code-fence stripping, and tagged-union dispatch need live validation.

### Gaps Summary

Two gaps identified:

**Gap 1 — FILT-01 off-budget exclusion missing from TransactionFilterer (PARTIAL).**

REQUIREMENTS.md FILT-01 explicitly lists "off-budget account transactions" as a filter condition. The TransactionFilterer has no accounts parameter and cannot perform this check. The CONTEXT document (SC-1 note and PLAN 16-01) documents this as an intentional design decision: since `ClassifyPayload` has no `accounts` field, the frontend is expected to pre-filter off-budget transactions before sending them. This is a reasonable architectural split (E2EE constraint means the server cannot read the budget file to look up account types), but FILT-01 as written is a backend filter requirement and it is not fully satisfied on the backend side.

Resolution options: (a) Acknowledge in REQUIREMENTS.md that off-budget filtering is delegated to the Phase 17 frontend, updating FILT-01 to note this split, or (b) accept this as a known deviation with an override if the frontend pre-filtering approach is the confirmed final design.

**Gap 2 — BE-03/SC-4 uses sequential loop, not the existing rate limiter (PARTIAL).**

ROADMAP SC-4 states requests are paced "using the existing sync-server rate limiter". The classify handler uses a `for...of` sequential loop with no rate limiter wired. The CONTEXT document explicitly authorized this as the Phase 16 implementation of BE-03 ("Process transactions sequentially... This satisfies BE-03 without porting actual-ai's full RateLimiter class"). The literal SC-4 requirement ("using the existing sync-server rate limiter") is not met, though the intent (no burst API calls) is achieved.

Resolution options: (a) Wire express-rate-limit or a per-request delay to the route to literally satisfy SC-4, or (b) update ROADMAP SC-4 to reflect the approved sequential-processing approach.

---

_Verified: 2026-05-02T18:07:57Z_
_Verifier: Claude (gsd-verifier)_

---
phase: 17-frontend-batch-classification-ui
plan: 01
subsystem: ui
tags: [react, typescript, modal, redux, ai-classification, fetch]

# Dependency graph
requires:
  - phase: 16-ai-classify-endpoint
    provides: /ai/classify-transactions POST endpoint and /ai/opt-in-status GET endpoint
  - phase: 12-cleanup-types-foundation
    provides: ClassifyResult, ClassifyResponse, ClassifyPayload types in loot-core
provides:
  - classify-transactions discriminated union member in modalsSlice.ts Modal type
  - Classify with AI toolbar button in AccountHeader with opt-in guard
  - onClassify handler with off-budget filtering, POST assembly, pushModal dispatch
  - Inline error display with 4-second auto-dismiss
  - classifyingTotal counter shown in in-flight label
affects:
  - 17-02 (ClassifyTransactionsModal reads classify-transactions modal options)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Opt-in guard via GET /ai/opt-in-status on component mount (useEffect with serverUrl dep)"
    - "Off-budget transaction filtering before POST: accounts.find(a => a.id === tx.account)?.offbudget !== 1"
    - "In-flight button label with total count: t('Classifying {{ total }} transactions…', { total: classifyingTotal })"
    - "pushModal dispatch after successful POST with full eligibleTransactions threaded through"

key-files:
  created: []
  modified:
    - packages/desktop-client/src/modals/modalsSlice.ts
    - packages/desktop-client/src/components/accounts/Header.tsx
    - packages/desktop-client/src/components/accounts/Account.tsx

key-decisions:
  - "Use proper type imports (import type from top of file) instead of inline import() syntax — consistent-type-imports ESLint rule forbids inline import()"
  - "rules={[]} passed from Account.tsx — empty array is safe; server handles missing rules; rules threading is a future optimization"
  - "Opt-in check runs on component mount, not on button press — avoids delayed UI feedback"

patterns-established:
  - "AI feature gated on opt-in: aiOptedIn state from GET /ai/opt-in-status, button not rendered when false"
  - "classifyingTotal set before POST, reflects eligibleTransactions.length (not a running counter since endpoint is batch)"

requirements-completed:
  - FE-01
  - FE-03

# Metrics
duration: 35min
completed: 2026-05-03
---

# Phase 17 Plan 01: Classify with AI Toolbar Button Summary

**Classify with AI button added to account toolbar with opt-in guard, off-budget filtering, batch POST to /ai/classify-transactions, and pushModal dispatch threading eligibleTransactions through to the review modal**

## Performance

- **Duration:** ~35 min
- **Started:** 2026-05-03T00:00:00Z
- **Completed:** 2026-05-03T00:05:49Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- `classify-transactions` discriminated union member added to `modalsSlice.ts` Modal type with `results`, `payees`, `categoryGroups`, and `transactions` options fields
- `AccountHeader` now checks `/ai/opt-in-status` on mount and conditionally renders the Classify with AI button
- `onClassify` handler assembles off-budget-filtered payload, POSTs to `/ai/classify-transactions`, dispatches `pushModal` with full context on success, shows inline 4-second error on failure
- In-flight label shows `Classifying N transactions…` where N is the eligible transaction count (FE-03 counter requirement)
- `Account.tsx` passes `categoryGroups`, `payees`, and `rules={[]}` to `AccountHeader`

## Task Commits

Each task was committed atomically:

1. **Task 1: Add classify-transactions to modalsSlice Modal union** - `62a2f651c` (feat)
2. **Task 2: Add Classify with AI button to Header.tsx** - `e292708b2` (feat)

## Files Created/Modified
- `packages/desktop-client/src/modals/modalsSlice.ts` - Added `ClassifyResult` import, `PayeeEntity` import, and `classify-transactions` union member with four options fields
- `packages/desktop-client/src/components/accounts/Header.tsx` - Added imports, new props (`categoryGroups`, `payees`, `rules`), AI state variables, opt-in `useEffect`, `onClassify` handler, toolbar button, inline error display
- `packages/desktop-client/src/components/accounts/Account.tsx` - Passes `categoryGroups={categoryGroups}`, `payees={payees}`, `rules={[]}` to `AccountHeader`

## Decisions Made
- Use proper top-of-file type imports instead of inline `import()` syntax — the project enforces `consistent-type-imports` ESLint rule which forbids inline `import()` type annotations. Plan suggested inline syntax but lint rejected it; switched to standard imports.
- `rules={[]}` passed as empty array from Account.tsx — the plan explicitly states this is safe and rules threading is a future optimization.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Switched from inline import() to top-of-file type imports in modalsSlice.ts and Header.tsx**
- **Found during:** Task 1 and Task 2 (lint run after implementation)
- **Issue:** Plan specified using inline `import('@actual-app/core/types/classify').ClassifyResult` syntax; the project's `typescript-eslint/consistent-type-imports` ESLint rule forbids this pattern
- **Fix:** Added `import type { ClassifyResult } from '@actual-app/core/types/classify'` to modalsSlice.ts; added `import type { ClassifyResponse } from '@actual-app/core/types/classify'` to Header.tsx; replaced inline imports with direct type references
- **Files modified:** modalsSlice.ts, Header.tsx
- **Verification:** `yarn lint` produces no errors on modified files; `yarn typecheck` exits 0
- **Committed in:** 62a2f651c (Task 1), e292708b2 (Task 2)

---

**Total deviations:** 1 auto-fixed (Rule 1 - import style)
**Impact on plan:** Fix was necessary for lint compliance. Functionally equivalent — same types, cleaner import style. No scope creep.

## Issues Encountered
None beyond the lint deviation above.

## Threat Surface Scan

All threats in the plan's threat model are addressed:

| Threat | Status |
|--------|--------|
| T-17-01 Spoofing — x-actual-token required | Mitigated: `x-actual-token` header sent on every request |
| T-17-04 DoS — parallel POSTs via repeated clicks | Mitigated: `isDisabled={classifying}` prevents concurrent requests; flag set before fetch, cleared in `finally` |

No new security surface introduced beyond what the threat model covers.

## Next Phase Readiness
- Plan 17-02 (ClassifyTransactionsModal) can now read `classify-transactions` modal options via `useModalState` — the Modal type is registered with all four fields including `transactions` for payee name/amount resolution
- The `eligibleTransactions` array is threaded from `onClassify` through `pushModal` options so Plan 17-02 does not need a separate data fetch

---
*Phase: 17-frontend-batch-classification-ui*
*Completed: 2026-05-03*

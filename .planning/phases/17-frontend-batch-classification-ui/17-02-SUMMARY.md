---
phase: 17-frontend-batch-classification-ui
plan: 02
subsystem: ui
tags: [react, typescript, modal, ai-classification, transactions-batch-update]

# Dependency graph
requires:
  - phase: 17-frontend-batch-classification-ui
    plan: 01
    provides: classify-transactions modal union member in modalsSlice with results/payees/categoryGroups/transactions options
affects:
  - Modals.tsx (classify-transactions case now registered and renders ClassifyTransactionsModal)

provides:
  - ClassifyTransactionsModal component with review table, checkbox state, payee/amount resolution, apply/discard actions
  - case 'classify-transactions' in Modals.tsx switch statement

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Extract<ModalType, { name: 'classify-transactions' }>['options'] — derives props type from modalsSlice union"
    - "payeeById Record<string, string> + txById Record<string, TransactionEntity> lookup maps from props arrays"
    - "useState<Set<string>> for checkedIds — pre-populated from all result transactionIds on open"
    - "Payee resolution: payeeById[tx?.payee ?? ''] ?? tx?.imported_payee ?? '—' (three-tier fallback)"
    - "Amount resolution: integerToCurrency(tx?.amount ?? 0) with styles.tnum tabular formatting"
    - "r.type !== 'existing' guard in apply handler — skips 'new' category results from write-back"
    - "ModalButtons leftContent pattern for footer with Discard left / Apply right layout"

key-files:
  created:
    - packages/desktop-client/src/components/modals/ClassifyTransactionsModal.tsx
  modified:
    - packages/desktop-client/src/components/Modals.tsx

key-decisions:
  - "Removed unused imports (ClassifyResult, CategoryGroupEntity, PayeeEntity) — lint flagged no-unused-vars; types come through Extract<ModalType, ...>['options'] so direct imports not needed"
  - "categoryGroups destructured as _categoryGroups — present in options type (for future use) but not consumed by the review table display; prefixed with _ to satisfy no-unused-vars lint rule"

requirements-completed:
  - FE-02

# Metrics
duration: ~15min
completed: 2026-05-03
---

# Phase 17 Plan 02: ClassifyTransactionsModal Summary

**ClassifyTransactionsModal created with scrollable review table, all-checked-by-default checkbox state, resolved payee names and amounts, and write-back via send('transactions-batch-update'); registered in Modals.tsx**

## Performance

- **Duration:** ~15 min
- **Started:** 2026-05-03T00:10:00Z
- **Completed:** 2026-05-03T05:14:39Z
- **Tasks:** 2
- **Files modified:** 2 (1 created, 1 modified)

## Accomplishments

- `ClassifyTransactionsModal.tsx` created with full review table implementation:
  - Scrollable 4-column table: checkbox | Payee | Amount | Suggested Category
  - All rows pre-checked on open (D-05 confirm-all with deselect pattern)
  - Master checkbox in header checks/unchecks all rows simultaneously
  - Per-row checkboxes update Apply Selected (N/M) count live
  - Payee resolved via `payeeById[tx?.payee ?? ''] ?? tx?.imported_payee ?? '—'` (three-tier fallback)
  - Amount resolved via `integerToCurrency(tx?.amount ?? 0)` with `styles.tnum` tabular formatting
  - Empty state branch (totalCount === 0) shows Close Review button only
  - Apply Selected writes only `type: 'existing'` checked rows via `send('transactions-batch-update')`
  - Discard Suggestions closes modal with no writes
  - T-17-06 threat mitigated: `r.type !== 'existing'` guard skips new-category suggestions from write-back
- `Modals.tsx` updated:
  - Import added: `import { ClassifyTransactionsModal } from './modals/ClassifyTransactionsModal'`
  - Case added: `case 'classify-transactions': return <ClassifyTransactionsModal key={key} {...modal.options} />`

## Task Commits

Each task was committed atomically:

1. **Task 1: Create ClassifyTransactionsModal.tsx** - `bbfd32a85` (feat)
2. **Task 2: Register ClassifyTransactionsModal in Modals.tsx** - `93b000466` (feat)

## Files Created/Modified

- `packages/desktop-client/src/components/modals/ClassifyTransactionsModal.tsx` — New file: modal component with review table, checkbox state management, payee/amount resolution, apply/discard handlers
- `packages/desktop-client/src/components/Modals.tsx` — Added import and `case 'classify-transactions'` switch entry

## Decisions Made

- Removed unused imports (`ClassifyResult`, `CategoryGroupEntity`, `PayeeEntity`) — lint flagged `no-unused-vars`; all types are derived through the `Extract<ModalType, { name: 'classify-transactions' }>['options']` pattern so direct imports were redundant
- `categoryGroups` destructured as `_categoryGroups` to satisfy lint — the prop is in the options type for future use (category name resolution) but not consumed by the current table display (category names come from `ClassifyResult.categoryName` and `ClassifyResult.suggestedCategoryName` directly)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Removed unused type imports to satisfy no-unused-vars lint rule**
- **Found during:** Task 1 (lint run after implementation)
- **Issue:** Plan's import block included `ClassifyResult`, `CategoryGroupEntity`, and `PayeeEntity` which the lint rule flagged as unused — all three types flow through the `Extract<>` pattern rather than being referenced directly
- **Fix:** Removed all three imports; kept only `TransactionEntity` which is directly used in the `txById` Record type annotation
- **Files modified:** ClassifyTransactionsModal.tsx
- **Commit:** bbfd32a85

**2. [Rule 1 - Bug] Prefixed categoryGroups with _ to satisfy no-unused-vars lint rule**
- **Found during:** Task 1 (lint run after implementation)
- **Issue:** `categoryGroups` was destructured in the function signature but not used in the component body; lint requires unused parameters to start with `_`
- **Fix:** Changed `categoryGroups,` to `categoryGroups: _categoryGroups,` in destructuring
- **Files modified:** ClassifyTransactionsModal.tsx
- **Commit:** bbfd32a85

---

**Total deviations:** 2 auto-fixed (Rule 1 - lint compliance)
**Impact on plan:** Functionally equivalent — same props, no behavior change. Necessary for lint compliance.

## Threat Surface Scan

T-17-06 (Tampering — categoryId written via batch-update) mitigated as planned: the apply handler uses `r.type !== 'existing'` guard, meaning only server-provided categoryId values from confirmed existing categories are written. No new threat surface introduced.

## Known Stubs

None — all data fields are fully wired from the transactions/payees props. No placeholder text or deferred TODO items.

## Self-Check

- [x] `packages/desktop-client/src/components/modals/ClassifyTransactionsModal.tsx` exists
- [x] `packages/desktop-client/src/components/Modals.tsx` contains `case 'classify-transactions'`
- [x] Commits `bbfd32a85` and `93b000466` exist in git log
- [x] `yarn typecheck` exits 0
- [x] `yarn lint:fix` produces no errors on modified files
- [x] No stubs found in ClassifyTransactionsModal.tsx

## Self-Check: PASSED

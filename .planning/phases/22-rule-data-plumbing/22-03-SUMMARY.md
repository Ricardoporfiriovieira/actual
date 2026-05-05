---
phase: 22-rule-data-plumbing
plan: 03
subsystem: frontend
tags: [typescript, react, ai, agent, sidebar, pending-actions, rule-engine, confirmation-ui]

# Dependency graph
requires:
  - phase: 22-01
    provides: "PendingAction union (CategorizeTransactionAction | CreateRuleAction | UpdateRuleAction)"
  - phase: 22-02
    provides: "AgentQueryResult with response + pendingActions from /ai/query HTTP response"
provides:
  - "AgentSidebar fetches rules via send('rules-get') in Promise.all (RULE-DATA-01 frontend half)"
  - "pendingActions extracted from /ai/query response and stored in component state"
  - "Inline confirmation strip rendering when pendingActions.length > 0 (RULE-FE-01)"
  - "handleConfirm() executing all action types via loot-core send()"
  - "fetchedRules state enabling update_rule full-entity merge (T-22-06 mitigation)"
affects:
  - 23-rule-tools

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Confirmation gate: pendingActions stored in React state; user must click Confirm before any mutations"
    - "fetchedRules.find() merge pattern for update_rule — spreads full RuleEntity, replaces actions field only"
    - "setPendingActions([]) at top of handleSend — prevents stale action double-confirmation (T-22-08)"

key-files:
  created: []
  modified:
    - packages/desktop-client/src/components/sidebar/AgentSidebar.tsx

key-decisions:
  - "D-09: describeAction() is a module-scope pure function (not inside component) — avoids React Compiler instability for non-reactive helpers"
  - "D-10: Trans component used for Confirm button label (linter auto-corrected from t() — AGENTS.md rule prefer-trans-over-t)"
  - "D-11: Confirmation strip is a sibling to the messages View, not nested inside it — ensures strip is always visible even when message list overflows"

patterns-established:
  - "Confirmation gate pattern: pendingActions → strip → Confirm/Cancel; no automatic mutation"

requirements-completed:
  - RULE-DATA-01
  - RULE-FE-01

# Metrics
duration: 6min
completed: 2026-05-05
---

# Phase 22 Plan 03: Frontend Rule UI Summary

**rules data fetch wired in Promise.all; pendingActions confirmation strip with handleConfirm executing categorize/create/update rule actions via loot-core send()**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-05-05T11:50:50Z
- **Completed:** 2026-05-05T11:56:06Z
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments

- `AgentSidebar.tsx`: Extended Promise.all with `send('rules-get')` — rules now ride in budgetData sent to `/ai/query` (RULE-DATA-01 frontend half)
- Added three new state variables: `pendingActions`, `isConfirming`, `fetchedRules`
- `handleSend` clears pendingActions at start (T-22-08 mitigation — no stale batch double-confirmation)
- Replaced `extractText` fallback helper with direct `data.pendingActions` extraction from `/ai/query` response (aligns with Plan 02 backend which now always returns plain string)
- Added `describeAction()` module-scope helper generating human-readable summaries for all three action types
- Added `handleConfirm()` that iterates pendingActions and dispatches per-type loot-core send():
  - `categorize_transaction` → `send('transaction-update', { id, category })`
  - `create_rule` → `send('rule-add', rule)`
  - `update_rule` → `fetchedRules.find(r => r.id === action.ruleId)` then `send('rule-update', { ...existing, actions })` — full RuleEntity required by server
- Inline confirmation strip renders when `pendingActions.length > 0`; hidden otherwise
- `isConfirming` disables both buttons (opacity 0.6, cursor not-allowed) and shows "Applying..." in place of action list
- Confirm uses `theme.buttonPrimaryBackground`; Cancel uses `theme.buttonNormalBackground`; strip border uses `theme.tableBorder`

## Task Commits

Each task committed atomically:

1. **Task 1: Add rules fetch, pendingActions state, extract pendingActions from response** — `e7005b268` (feat)
2. **Task 2: Add handleConfirm() and inline confirmation strip JSX** — `d601f0142` (feat)

## Files Created/Modified

- `packages/desktop-client/src/components/sidebar/AgentSidebar.tsx` — Added PendingAction/RuleEntity imports; three new state vars; send('rules-get') in Promise.all; rules in budgetData; setFetchedRules; removed extractText; setPendingActions(incoming); describeAction() helper; handleConfirm(); confirmation strip JSX

## Decisions Made

- Module-scope `describeAction()` (D-09): pure helper not needing React context, avoids any React Compiler issues with closures over reactive state
- `Trans` component for "Confirm" button label (D-10): linter auto-applied `prefer-trans-over-t` rule during lint:fix pass — accepted as correct per AGENTS.md
- Strip is sibling to messages View, not nested inside scrollable area (D-11): strip remains visible even when message list overflows

## Deviations from Plan

### Minor Auto-Corrections (Linter)

**1. [Rule 1 - Bug] Linter replaced t('Confirm') with <Trans>Confirm</Trans>**
- **Found during:** Post-edit yarn lint:fix run
- **Issue:** The `prefer-trans-over-t` ESLint rule flagged `{t('Confirm')}` in the JSX button — the linter auto-fixed it to `{<Trans>Confirm</Trans>}` and added `Trans` to the react-i18next import
- **Fix:** Accepted linter output — matches AGENTS.md convention requirement
- **Files modified:** `packages/desktop-client/src/components/sidebar/AgentSidebar.tsx`
- **Commit:** Included in Task 2 commit `d601f0142`

## Known Stubs

None — all action types have concrete send() implementations. The skip-on-not-found behavior for `update_rule` when `fetchedRules.find()` returns undefined is intentional and documented (Phase 14 will add UUID pre-validation with user-visible error).

## Threat Flags

None beyond what was planned — the confirmation gate (T-22-05), fetchedRules.find guard (T-22-06), and setPendingActions clear at handleSend start (T-22-08) are all implemented as specified in the plan threat model.

## Self-Check: PASSED

- [x] `packages/desktop-client/src/components/sidebar/AgentSidebar.tsx` exists and modified
- [x] Commit `e7005b268` exists (Task 1)
- [x] Commit `d601f0142` exists (Task 2)
- [x] `grep "import type.*PendingAction"` returns 1 line
- [x] `grep "import type.*RuleEntity"` returns 1 line
- [x] `grep "send('rules-get')"` returns 1 line
- [x] `grep "rules: rulesData"` returns 1 line
- [x] `grep "setPendingActions(incoming)"` returns 1 line
- [x] `grep "extractText"` returns 0 lines
- [x] `grep "handleConfirm"` returns multiple lines (definition + onClick)
- [x] `grep "describeAction"` returns multiple lines (definition + usage)
- [x] `grep "fetchedRules.find"` returns 1 line
- [x] `grep "pendingActions.length > 0"` returns 1 line
- [x] TypeScript typecheck: `All files passed`

---
*Phase: 22-rule-data-plumbing*
*Completed: 2026-05-05*

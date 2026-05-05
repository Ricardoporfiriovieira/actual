---
phase: 22-rule-data-plumbing
plan: 01
subsystem: api
tags: [typescript, types, ai-actions, rule-engine, discriminated-union]

# Dependency graph
requires:
  - phase: 12-cleanup-types-foundation
    provides: "NewRuleEntity and RuleActionEntity types in @actual-app/core/types/models/rule"
provides:
  - "Widened PendingAction union with three variants: CategorizeTransactionAction, CreateRuleAction, UpdateRuleAction"
  - "CreateRuleAction.rule typed as NewRuleEntity (no inline shape)"
  - "UpdateRuleAction with ruleId and RuleActionEntity[] for actions-only updates"
affects:
  - 22-02-backend-rule-pipeline
  - 22-03-frontend-rule-ui
  - 23-rule-tools

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "PendingAction discriminated union — import domain entity types from @actual-app/core/types/models/* rather than redefining inline shapes"

key-files:
  created: []
  modified:
    - packages/loot-core/src/types/ai-actions.ts

key-decisions:
  - "D-04: Use NewRuleEntity directly in CreateRuleAction — avoids drift if rule model evolves"
  - "D-05: UpdateRuleAction carries ruleId + RuleActionEntity[] only — stage/conditions changes are out of scope for Phase 23"
  - "D-06: PendingAction union widened to three variants (CategorizeTransactionAction | CreateRuleAction | UpdateRuleAction)"

patterns-established:
  - "Import from @actual-app/core/types/models/<model> — same pattern as worker.ts for AccountEntity, CategoryEntity, TransactionEntity"

requirements-completed:
  - RULE-TYPES-01

# Metrics
duration: 5min
completed: 2026-05-05
---

# Phase 22 Plan 01: Rule Data Plumbing Summary

**PendingAction discriminated union widened with UpdateRuleAction and CreateRuleAction using NewRuleEntity from rule.ts**

## Performance

- **Duration:** 5 min
- **Started:** 2026-05-05T00:00:00Z
- **Completed:** 2026-05-05T00:05:00Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Replaced inline rule shape in CreateRuleAction with NewRuleEntity imported from @actual-app/core/types/models/rule — no more drift risk
- Added UpdateRuleAction with ruleId + RuleActionEntity[] for Phase 23 actions-only update tooling
- PendingAction union now has three variants, enabling Phase 23 tools to call collector.add({ type: 'create_rule', ... }) and collector.add({ type: 'update_rule', ... }) without compiler rejection
- TypeScript compilation (yarn workspace @actual-app/core typecheck) passes with no errors

## Task Commits

Each task was committed atomically:

1. **Task 1: Widen PendingAction types — add UpdateRuleAction, use NewRuleEntity** - `5534d115e` (feat)

## Files Created/Modified
- `packages/loot-core/src/types/ai-actions.ts` - Widened PendingAction union: CreateRuleAction references NewRuleEntity, new UpdateRuleAction variant added

## Decisions Made
- Used multi-line import block for NewRuleEntity and RuleActionEntity (same style as existing code in worker.ts)
- Did not import RuleConditionEntity — not needed since NewRuleEntity.conditions is already typed as RuleConditionEntity[] within rule.ts

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Types are ready for Plan 22-02 (backend rule pipeline) and Plan 22-03 (frontend rule UI)
- Phase 23 rule tools can reference CreateRuleAction and UpdateRuleAction without compiler errors

---
*Phase: 22-rule-data-plumbing*
*Completed: 2026-05-05*

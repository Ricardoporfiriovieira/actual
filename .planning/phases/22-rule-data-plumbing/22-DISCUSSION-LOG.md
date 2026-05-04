# Phase 22: Rule Data Plumbing - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-04
**Phase:** 22-rule-data-plumbing
**Areas discussed:** pendingActions pipeline, rule type scope, UpdateRuleAction shape, confirmation UI

---

## pendingActions pipeline

| Option                        | Description                                                                                                                                                                                                                                                                                     | Selected |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Build the full pipeline       | Phase 22 builds the complete pendingActions flow end-to-end: HTTP response includes pendingActions[], AgentSidebar reads and displays pending actions with a simple confirmation modal (covers both categorization and rule actions). Phase 14 later enhances UUID validation and the modal UX. | ✓        |
| Wire rules only, stub confirm | Phase 22 only wires the rule execution cases in AgentSidebar with window.confirm() as placeholder. No HTTP response changes, no categorization handling.                                                                                                                                        |          |
| Implement Phase 14 first      | Stop Phase 22 planning and run /gsd-plan-phase 14 first to build the confirmation infrastructure, then return to Phase 22 for rule-specific additions.                                                                                                                                          |          |

**User's choice:** Build the full pipeline
**Notes:** Phases 13-15 are not started; Phase 22 must include the pendingActions wiring (agent → worker → manager → HTTP → frontend) that Phase 13 deferred. Phase 14 will add UUID validation and modal UX on top.

---

## Rule type scope

| Option                           | Description                                                                                                                                                         | Selected |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Full NewRuleEntity compatibility | Replace the narrow type with the full RuleConditionEntity/RuleActionEntity union types from loot-core models/rule.ts. Phase 23 tools are type-checked from day one. | ✓        |
| Wide but self-contained          | Define wider inline types in ai-actions.ts without importing from models/rule.ts — avoids cross-package type dependency but sacrifices precision.                   |          |

**User's choice:** Full NewRuleEntity compatibility
**Notes:** Import `NewRuleEntity` directly from `@actual-app/core/types/models/rule` so the type stays in sync as the rule model evolves.

---

## UpdateRuleAction shape

| Option                 | Description                                                                                                                                            | Selected |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Actions only           | UpdateRuleAction = { type: 'update_rule'; ruleId: string; actions: RuleActionEntity[] }. Matches RULE-04 intent.                                       | ✓        |
| Partial<NewRuleEntity> | UpdateRuleAction = { type: 'update_rule'; ruleId: string; changes: Partial<NewRuleEntity> }. More flexible but more risk of incorrect partial updates. |          |

**User's choice:** Actions only
**Notes:** RULE-04 specifically says "accepts ruleId and updated actions" — stage/condition changes are not in scope.

---

## Confirmation UI

| Option                               | Description                                                                                                                                                    | Selected |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Inline chat message + Yes/No buttons | Agent response appears in chat. Below it, a confirmation strip shows pending action summaries with Confirm and Cancel buttons. No modal, stays in the sidebar. | ✓        |
| Simple modal overlay                 | A basic modal pops up listing pending actions. Phase 14 adds validation and richer UX.                                                                         |          |
| window.confirm() stub                | Use window.confirm() as a placeholder now and defer UI design to Phase 14.                                                                                     |          |

**User's choice:** Inline chat message + Yes/No buttons
**Notes:** Confirmation strip rendered inline in chat — plain-language summaries + Confirm/Cancel. Phase 14 will upgrade to a full modal with UUID validation.

---

## Claude's Discretion

- Exact plain-language rendering of pending action summaries
- Whether to batch categorize_transaction actions or execute one by one
- Exact `rule-update` send() signature (check loot-core updateRule before implementing)

## Deferred Ideas

- UUID pre-validation before execution — Phase 14
- Full confirmation modal upgrade — Phase 14
- `isApplying` sidebar lock state — Phase 14/INFRA-05

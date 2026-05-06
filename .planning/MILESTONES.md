# Milestones

## v1.7 — AI Rule Assistant

**Shipped:** 2026-05-06
**Phases:** 22-23 (2 phases, 6 plans)
**Source changes:** 9 files, 857 insertions, 142 deletions
**Timeline:** 2026-05-04 → 2026-05-06 (3 days)
**Git range:** 366b1caee → 18a37ad18 (29 commits)

### Delivered

Full rule management capability for the AI agent — users can list, understand, create, and update Actual Budget rules through natural language conversation, with all mutations gated behind a frontend confirmation strip.

### Key Accomplishments

1. **PendingAction type extended** — `CreateRuleAction` (using `NewRuleEntity` directly) and `UpdateRuleAction` (ruleId + `RuleActionEntity[]`) added to the discriminated union in `ai-actions.ts`
2. **Backend rule pipeline wired** — `processQuery()` returns `AgentQueryResult`, worker maps `rules-get` to in-memory context, `/ai/query` HTTP response includes `pendingActions`
3. **Frontend confirmation gate** — AgentSidebar fetches rules via `send('rules-get')`, stores `pendingActions` in component state, renders inline confirmation strip, `handleConfirm()` dispatches `rules-add`/`rule-update` via loot-core
4. **Four rule tools** — `list_rules` (UUID resolution), `suggest_rules_for_uncategorized` (frequency-based, filtered to valid categories), `create_rule` (flatValues UUID validation), `update_rule` (ruleId existence check)
5. **System prompt rule management section** — full workflow guidance (list → explain → queue → confirm), stage selection (null/pre), condition guidance (is/contains), UUID hygiene, PT-BR examples
6. **5 code review warnings resolved** — filter correctness (WR-01), array UUID validation (WR-02), silent tool-drop fix (WR-03), dead code removal (WR-04), deleted-category filter (WR-05)

### Known Deferred Items

8 items acknowledged at close (see STATE.md Deferred Items):

- UAT gaps: Phases 10 (v1.3), 17 (v1.5), 19 (v1.6)
- Verification gaps: Phases 10, 17, 19
- Quick task completion markers: ep3, ep4

### Archive

- Roadmap: `.planning/milestones/v1.7-ROADMAP.md`
- Requirements: `.planning/milestones/v1.7-REQUIREMENTS.md`

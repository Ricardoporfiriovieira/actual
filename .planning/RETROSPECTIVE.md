# Project Retrospective

_A living document updated after each milestone. Lessons feed forward into future planning._

## Milestone: v1.7 — AI Rule Assistant

**Shipped:** 2026-05-06
**Phases:** 2 (22-23) | **Plans:** 6 | **Timeline:** 3 days (2026-05-04 → 2026-05-06)

### What Was Built

- `PendingAction` union extended with `CreateRuleAction` + `UpdateRuleAction` variants
- Backend rule pipeline: `rules-get` in worker in-memory context, `processQuery()` returns `AgentQueryResult`, `/ai/query` response includes `pendingActions`
- AgentSidebar confirmation strip for rule mutations (`rules-add` / `rule-update`)
- Four rule tools: `list_rules`, `suggest_rules_for_uncategorized`, `create_rule`, `update_rule`
- System prompt `## RULE MANAGEMENT` section with stage/condition guidance and PT-BR examples
- 5 code review warnings fixed post-execution (WR-01 through WR-05)

### What Worked

- **Structural Collector type** — using `type Collector = { add: ... }` to avoid oxlint import path rewriting was a clean solution that took one debug cycle to discover and is now established pattern
- **Wave-based execution inline** — when gsd-sdk is unavailable, executing plans directly in orchestrator context is faster than trying to spawn subagents
- **Code review after execution** — `/gsd-code-review-fix 23` caught and fixed 5 real issues (filter logic bug, array validation gap, silent tool drop) before shipping

### What Was Inefficient

- **oxlint import rewrite** — hit the `../action-collector.js` → `#ai/action-collector` path alias rewrite unexpectedly; required a debugging cycle and rethinking the import approach
- **v1.7 executed out of order** — phases 22-23 shipped while v1.3, v1.4, v1.5, v1.6 are still paused; creates a non-linear milestone history that complicates /gsd-complete-milestone scope reasoning

### Patterns Established

- **`Collector` structural type** — use `type Collector = { add: (action: PendingAction) => void }` when importing ActionCollector would trigger oxlint path rewriting
- **`modelWithTools` per-query** — bind inside `processQuery()` when tools depend on per-query state (collector, etc.)
- **`setPendingActions([])` at start of `handleSend`** — prevents stale-batch double-confirmation on rapid resubmission
- **`fetchedRules.find()` merge** — when server requires full entity for update but client only has partial changes, spread existing entity and replace specific fields

### Key Lessons

1. **oxlint rewrites relative imports from subdirectories** — `../foo.js` becomes `#ai/foo` if the path alias exists. Use absolute imports (`@actual-app/core/...`) or structural types to avoid this.
2. **Code review catches real bugs** — WR-01 (double-criterion filter), WR-02 (array UUID validation gap), WR-03 (silent tool drop) were all substantive correctness issues, not style nits.
3. **Milestone ordering debt** — skipping v1.3/v1.4 creates UAT/verification gaps in paused phases that accumulate and complicate milestone close audits.

### Cost Observations

- Model: claude-sonnet-4-6 throughout
- Sessions: ~3 (execute, code-review-fix, progress+complete-milestone)
- Notable: inline orchestration (no subagents) kept token cost low for a 2-phase milestone

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Key Pattern Established                                                                                  |
| --------- | -------------------------------------------------------------------------------------------------------- |
| v1.7      | Structural Collector type; per-query modelWithTools binding; code review as standard post-execution step |

### Recurring Issues

| Issue                     | Milestones Affected |                               Resolution |
| ------------------------- | ------------------- | ---------------------------------------: |
| oxlint import rewriting   | v1.7                | Use structural types or absolute imports |
| Paused milestone UAT gaps | v1.3, v1.5, v1.6    |    Accept at close; resume on next cycle |

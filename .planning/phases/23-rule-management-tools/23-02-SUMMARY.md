---
plan: 23-02
phase: 23-rule-management-tools
status: complete
completed: 2026-05-06
---

## Summary

Added `create_rule` and `update_rule` write-back tool functions to `tools/index.ts`, and registered all four rule tools in `agent.ts`. The `modelWithTools` binding was moved inside `processQuery()` to include per-query `collectorTools` with the `ActionCollector` in closure scope.

## What Was Built

### tools/index.ts changes

- **`Collector` interface** — structural type `{ add: (action: PendingAction) => void }` defined locally; avoids relative `../` import that the oxlint path rewriter mis-resolves
- **`create_rule(context, collector, params)`** — validates category UUIDs in conditions/actions against `get-categories` categoryMap; returns `{ error }` for unknown UUIDs; calls `collector.add({ type: 'create_rule', rule })` and returns `redact({ success: true, queued: 'create_rule' })` on success
- **`update_rule(context, collector, params)`** — validates ruleId against `rules-get` result; returns `{ error }` if not found; calls `collector.add({ type: 'update_rule', ruleId, actions })` and returns `redact({ success: true, queued: 'update_rule' })` on success

### agent.ts changes

- Updated import to include `create_rule`, `list_rules`, `suggest_rules_for_uncategorized`, `update_rule`
- `list_rules` + `suggest_rules_for_uncategorized` added to outer `tools` array in `createAgent()` (no collector dependency)
- `create_rule` + `update_rule` constructed as `collectorTools` inside `processQuery()` — `collector` (per-query) is in closure scope
- `allTools = [...tools, ...collectorTools]` — combined array used for `model.bind({ tools: allTools })` and `allTools.find()` for tool dispatch
- Removed outer `const modelWithTools = model.bind({ tools })` — binding now happens per-query inside `processQuery()`

## Key Files

- **Modified**: `packages/sync-server/src/ai/tools/index.ts` — added `PendingAction` import, `Collector` type, `create_rule`, `update_rule`
- **Modified**: `packages/sync-server/src/ai/agent.ts` — all 4 rule tools registered; `collectorTools` + `allTools` pattern inside `processQuery()`

## Deviations

- Used structural `Collector` type instead of importing `ActionCollector` class — oxlint rewrote `'../action-collector.js'` to `'#ai/action-collector'` (non-existent alias). Structural type is equivalent and avoids the linter path issue.

## Verification

```
✓ create_rule exported from tools/index.ts (line 246)
✓ update_rule exported from tools/index.ts (line 292)
✓ Collector structural type defined (avoids linter import rewrite)
✓ create_rule + update_rule use (context, collector, params) 3-arg signature
✓ UUID validation returns { error } object (not thrown)
✓ ruleId validation returns { error } object (not thrown)
✓ agent.ts imports all 4 new tool functions
✓ collectorTools + allTools inside processQuery()
✓ allTools.find() used for tool dispatch
✓ yarn typecheck passes — 0 errors
```

## Self-Check: PASSED

- All 4 rule tools registered in agent.ts
- create_rule + update_rule constructed inside processQuery() with collector in closure
- allTools used for model binding and tool lookup
- UUID validation in create_rule returns structured { error }, not thrown exception
- ruleId validation in update_rule returns structured { error }, not thrown exception
- yarn typecheck passes with no new errors
